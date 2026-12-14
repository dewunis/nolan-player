use super::playback_controls::validate_playback_command;
use reqwest::Url;
use sqlx::SqlitePool;
use std::{
    path::PathBuf,
    sync::{
        Arc, Mutex, MutexGuard,
        mpsc::{Receiver, RecvTimeoutError},
    },
    thread,
    time::{Duration, Instant},
};
use tokio::sync::{broadcast, watch};

use crate::player::{
    models::PlaybackRequest,
    mpv::{MpvEvent, MpvProperty, interactions::PlayerInteraction},
    state::{PlaybackMedia, PlaybackSnapshot, PlaybackStateMachine, PlaybackStatus},
    stream_resolver::StreamResolver,
    worker::{PlayerCommand, PlayerWorker, PlayerWorkerEvent},
};

use super::{media::MediaRepository, session::PlaybackSession};

const POSITION_UPDATE_INTERVAL: Duration = Duration::from_millis(250);

const EVENT_RECEIVE_TIMEOUT: Duration = Duration::from_millis(100);

const INTERACTION_CHANNEL_CAPACITY: usize = 32;

struct EngineState {
    machine: PlaybackStateMachine,
    sessions: PlaybackSession,
}

impl Default for EngineState {
    fn default() -> Self {
        Self {
            machine: PlaybackStateMachine::new(),
            sessions: PlaybackSession::default(),
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub(crate) struct SessionInteraction {
    pub session_id: u64,
    pub action: PlayerInteraction,
}

struct SharedState {
    state: Mutex<EngineState>,
    snapshots: watch::Sender<PlaybackSnapshot>,
    interactions: broadcast::Sender<SessionInteraction>,
}

impl SharedState {
    fn lock(&self) -> MutexGuard<'_, EngineState> {
        self.state.lock().unwrap_or_else(|error| error.into_inner())
    }

    fn publish(&self, state: &EngineState) {
        self.snapshots
            .send_replace(state.machine.snapshot().clone());
    }
}

struct EngineInner {
    library_path: PathBuf,
    worker: Mutex<Option<PlayerWorker>>,
    shared: Arc<SharedState>,
    window_handle: Mutex<Option<usize>>,
}

#[derive(Clone)]
pub struct PlaybackEngine {
    inner: Arc<EngineInner>,
}

impl PlaybackEngine {
    pub fn new(library_path: PathBuf) -> Self {
        let state = EngineState::default();

        let (snapshots, _) = watch::channel(state.machine.snapshot().clone());

        let (interactions, _) = broadcast::channel(INTERACTION_CHANNEL_CAPACITY);

        let shared = Arc::new(SharedState {
            state: Mutex::new(state),
            snapshots,
            interactions,
        });

        Self {
            inner: Arc::new(EngineInner {
                library_path,
                worker: Mutex::new(None),
                shared,
                window_handle: Mutex::new(None),
            }),
        }
    }

    pub fn set_window_handle(&self, handle: usize) -> Result<(), String> {
        if handle == 0 {
            return Err("Handle de fenêtre invalide.".into());
        }

        let mut window_handle = self
            .inner
            .window_handle
            .lock()
            .map_err(|_| "Surface vidéo indisponible.".to_string())?;

        *window_handle = Some(handle);

        Ok(())
    }

    pub fn window_handle(&self) -> Option<usize> {
        self.inner
            .window_handle
            .lock()
            .ok()
            .and_then(|handle| *handle)
    }

    pub fn snapshot(&self) -> PlaybackSnapshot {
        self.inner.shared.lock().machine.snapshot().clone()
    }

    pub fn subscribe(&self) -> watch::Receiver<PlaybackSnapshot> {
        self.inner.shared.snapshots.subscribe()
    }

    pub(crate) fn subscribe_interactions(&self) -> broadcast::Receiver<SessionInteraction> {
        self.inner.shared.interactions.subscribe()
    }

    pub(crate) fn is_interaction_current(&self, interaction: &SessionInteraction) -> bool {
        let state = self.inner.shared.lock();

        state.sessions.is_active_session(interaction.session_id)
            && state.machine.snapshot().status.is_active()
    }

    pub async fn load(&self, pool: &SqlitePool, request: PlaybackRequest) -> Result<(), String> {
        // Cancel the old session's pending recovery before resolving a new URL.
        if let Ok(worker) = self.inner.worker.lock()
            && let Some(worker) = worker.as_ref()
        {
            worker.cancel_recovery();
        }
        let request_id = {
            let mut state = self.inner.shared.lock();

            state.sessions.next_request()
        };

        let (media, url) = tokio::try_join!(
            MediaRepository::find(pool, &request),
            StreamResolver::resolve(pool, &request),
        )?;

        let engine = self.clone();

        tauri::async_runtime::spawn_blocking(move || engine.load_resolved(request_id, media, url))
            .await
            .map_err(|_| "Impossible d'exécuter la demande de lecture.".to_string())?
    }

    fn load_resolved(&self, request_id: u64, media: PlaybackMedia, url: Url) -> Result<(), String> {
        let is_live = media.media_type == crate::player::models::PlaybackMediaType::Live;

        let mut worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        let (session_id, volume, muted) = {
            let mut state = self.inner.shared.lock();

            if !state.sessions.is_latest_request(request_id) {
                return Err("Demande de lecture remplacée.".into());
            }

            let session_id = state.sessions.next_session();

            let volume = state.machine.snapshot().volume;

            let muted = state.machine.snapshot().muted;

            state
                .machine
                .handle_worker_event(&PlayerWorkerEvent::Stopped);

            state.machine.begin_loading(media);

            self.inner.shared.publish(&state);

            (session_id, volume, muted)
        };

        if let Some(mut previous) = worker.take()
            && let Err(error) = previous.shutdown()
        {
            self.fail_session(session_id, error.clone());

            return Err(error);
        }

        {
            let mut state = self.inner.shared.lock();

            if !state.sessions.is_latest_request(request_id) {
                state
                    .machine
                    .handle_worker_event(&PlayerWorkerEvent::Stopped);

                self.inner.shared.publish(&state);

                return Err("Demande de lecture remplacée.".into());
            }
        }

        let window_handle = self.window_handle();

        let (mut next_worker, events) =
            match PlayerWorker::spawn_with_window(self.inner.library_path.clone(), window_handle) {
                Ok(result) => result,

                Err(error) => {
                    self.fail_session(session_id, error.clone());

                    return Err(error);
                }
            };

        if let Err(error) =
            Self::spawn_event_bridge(Arc::clone(&self.inner.shared), session_id, events)
        {
            self.fail_session(session_id, error.clone());

            let _ = next_worker.shutdown();

            return Err(error);
        }

        let result = (|| -> Result<(), String> {
            if let Some(volume) = volume {
                next_worker.send(PlayerCommand::SetVolume {
                    volume: volume.clamp(0.0, 100.0).round() as u8,
                    show_osd: false,
                })?;
            }

            if let Some(muted) = muted {
                next_worker.send(PlayerCommand::SetMute {
                    muted,
                    show_osd: false,
                })?;
            }

            next_worker.send(PlayerCommand::Load { url, is_live })?;

            Ok(())
        })();

        if let Err(error) = result {
            self.fail_session(session_id, error.clone());

            let _ = next_worker.shutdown();

            return Err(error);
        }

        *worker = Some(next_worker);

        Ok(())
    }

    pub fn play(&self) -> Result<(), String> {
        self.send(PlayerCommand::Play)
    }

    pub fn pause(&self) -> Result<(), String> {
        self.send(PlayerCommand::Pause)
    }

    pub fn set_volume(&self, volume: u8) -> Result<(), String> {
        self.send(PlayerCommand::SetVolume {
            volume: volume.min(100),
            show_osd: true,
        })
    }

    pub fn set_mute(&self, muted: bool) -> Result<(), String> {
        self.send(PlayerCommand::SetMute {
            muted,
            show_osd: true,
        })
    }

    pub fn select_audio_track(&self, track_id: i64) -> Result<(), String> {
        self.send_track_command(PlayerCommand::SelectAudioTrack { track_id })
    }

    pub fn select_subtitle_track(&self, track_id: Option<i64>) -> Result<(), String> {
        self.send_track_command(PlayerCommand::SelectSubtitleTrack { track_id })
    }

    pub fn seek_absolute(&self, position: f64) -> Result<(), String> {
        self.send_playback_command(PlayerCommand::SeekAbsolute { position })
    }

    pub fn seek_relative(&self, offset: f64) -> Result<(), String> {
        self.send_playback_command(PlayerCommand::SeekRelative { offset })
    }

    pub fn set_speed(&self, speed: f64) -> Result<(), String> {
        self.send_playback_command(PlayerCommand::SetSpeed { speed })
    }

    fn send_playback_command(&self, command: PlayerCommand) -> Result<(), String> {
        let worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        let worker = worker
            .as_ref()
            .ok_or_else(|| "Aucune session de lecture active.".to_string())?;

        if !worker.is_running() {
            return Err("Le lecteur est arrêté.".into());
        }

        let state = self.inner.shared.lock();

        let command = validate_playback_command(state.machine.snapshot(), command)?;

        worker.send(command)
    }

    fn send_track_command(&self, command: PlayerCommand) -> Result<(), String> {
        // Keep the worker locked during validation
        // and command submission.
        //
        // This prevents load_resolved() from replacing
        // the worker between these two operations.

        let worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        let worker = worker
            .as_ref()
            .ok_or_else(|| "Aucune session de lecture active.".to_string())?;

        if !worker.is_running() {
            return Err("Le lecteur est arrêté.".into());
        }

        let state = self.inner.shared.lock();

        Self::validate_track_command(state.machine.snapshot(), &command)?;

        // Do not modify the snapshot optimistically.
        // MPV remains the source of truth.

        worker.send(command)
    }

    fn validate_track_command(
        snapshot: &PlaybackSnapshot,
        command: &PlayerCommand,
    ) -> Result<(), String> {
        if !snapshot.initialized {
            return Err("Le lecteur n'est pas initialisé.".into());
        }

        if snapshot.media.is_none() {
            return Err("Aucun média n'est actuellement chargé.".into());
        }

        if !matches!(
            snapshot.status,
            PlaybackStatus::Ready
                | PlaybackStatus::Playing
                | PlaybackStatus::Paused
                | PlaybackStatus::Buffering
        ) {
            return Err("Le média n'est pas prêt pour la sélection des pistes.".into());
        }

        match command {
            PlayerCommand::SelectAudioTrack { track_id } => {
                if *track_id <= 0 {
                    return Err("Identifiant de piste audio invalide.".into());
                }

                if !snapshot.tracks.has_audio(*track_id) {
                    return Err("Cette piste audio est indisponible.".into());
                }
            }

            PlayerCommand::SelectSubtitleTrack { track_id } => {
                if let Some(track_id) = track_id {
                    if *track_id <= 0 {
                        return Err("Identifiant de sous-titre invalide.".into());
                    }

                    if !snapshot.tracks.has_subtitle(*track_id) {
                        return Err("Ce sous-titre est indisponible.".into());
                    }
                }
            }

            _ => {
                return Err("Commande de sélection de piste invalide.".into());
            }
        }

        Ok(())
    }

    pub fn stop(&self) -> Result<(), String> {
        let worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        {
            let mut state = self.inner.shared.lock();

            state.sessions.next_request();
        }

        if let Some(worker) = worker.as_ref()
            && worker.is_running()
        {
            worker.cancel_recovery();
            return worker.send(PlayerCommand::Stop);
        }

        Ok(())
    }

    fn send(&self, command: PlayerCommand) -> Result<(), String> {
        let worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        let worker = worker
            .as_ref()
            .ok_or_else(|| "Aucune session de lecture active.".to_string())?;

        if !worker.is_running() {
            return Err("Le lecteur est arrêté.".into());
        }

        worker.send(command)
    }

    fn fail_session(&self, session_id: u64, message: String) {
        let mut state = self.inner.shared.lock();

        if !state.sessions.is_active_session(session_id) {
            return;
        }

        state.sessions.next_session();

        state
            .machine
            .handle_worker_event(&PlayerWorkerEvent::FatalError { message });

        self.inner.shared.publish(&state);
    }

    fn spawn_event_bridge(
        shared: Arc<SharedState>,
        session_id: u64,
        events: Receiver<PlayerWorkerEvent>,
    ) -> Result<(), String> {
        thread::Builder::new()
            .name(format!("nolan-player-events-{session_id}"))
            .spawn(move || {
                Self::consume_events(shared, session_id, events);
            })
            .map_err(|_| "Impossible de créer le canal d'événements.".to_string())?;

        Ok(())
    }

    fn consume_events(
        shared: Arc<SharedState>,
        session_id: u64,
        events: Receiver<PlayerWorkerEvent>,
    ) {
        let mut last_publish = Instant::now();

        let mut pending_position = false;

        loop {
            let received = events.recv_timeout(EVENT_RECEIVE_TIMEOUT);

            let mut state = shared.lock();

            if !state.sessions.is_active_session(session_id) {
                break;
            }

            match received {
                Ok(event) => {
                    if let PlayerWorkerEvent::Mpv {
                        event: MpvEvent::Interaction { action },
                    } = &event
                        && state.machine.snapshot().status.is_active()
                    {
                        let _ = shared.interactions.send(SessionInteraction {
                            session_id,
                            action: *action,
                        });
                    }

                    let is_position_event = matches!(
                        &event,
                        PlayerWorkerEvent::Mpv {
                            event: MpvEvent::PropertyChange {
                                property: MpvProperty::TimePos,
                                ..
                            }
                        }
                    );

                    let stopped = matches!(&event, PlayerWorkerEvent::Stopped);

                    let changed = state.machine.handle_worker_event(&event);

                    if changed {
                        if is_position_event {
                            pending_position = true;
                        } else {
                            shared.publish(&state);

                            last_publish = Instant::now();

                            pending_position = false;
                        }
                    }

                    if stopped {
                        break;
                    }
                }

                Err(RecvTimeoutError::Timeout) => {}

                Err(RecvTimeoutError::Disconnected) => {
                    if state.machine.snapshot().status != PlaybackStatus::Error {
                        state
                            .machine
                            .handle_worker_event(&PlayerWorkerEvent::FatalError {
                                message: "Le moteur vidéo s'est déconnecté.".into(),
                            });

                        shared.publish(&state);
                    }

                    break;
                }
            }

            if pending_position && last_publish.elapsed() >= POSITION_UPDATE_INTERVAL {
                shared.publish(&state);

                last_publish = Instant::now();

                pending_position = false;
            }
        }
    }

    pub async fn shutdown(&self) -> Result<(), String> {
        let engine = self.clone();

        tauri::async_runtime::spawn_blocking(move || engine.shutdown_blocking())
            .await
            .map_err(|_| "Impossible d'arrêter le lecteur.".to_string())?
    }

    fn shutdown_blocking(&self) -> Result<(), String> {
        let mut worker = self
            .inner
            .worker
            .lock()
            .map_err(|_| "Le moteur vidéo est indisponible.".to_string())?;

        {
            let mut state = self.inner.shared.lock();

            state.sessions.next_request();

            state.sessions.next_session();

            state
                .machine
                .handle_worker_event(&PlayerWorkerEvent::Stopped);

            self.inner.shared.publish(&state);
        }

        if let Some(mut worker) = worker.take() {
            worker.shutdown()?;
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::player::{
        models::PlaybackMediaType,
        mpv::{MediaTrack, MediaTracks, MpvPropertyValue, TrackType},
    };

    fn library_path() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("vendor")
            .join("libmpv")
            .join("windows")
            .join("x86_64")
            .join("libmpv-2.dll")
    }

    fn track(id: i64, track_type: TrackType, selected: bool) -> MediaTrack {
        MediaTrack {
            id,
            track_type,
            title: None,
            language: None,
            codec: None,
            selected,
            is_default: false,
            forced: false,
            external: false,
        }
    }

    fn snapshot_with_tracks() -> PlaybackSnapshot {
        PlaybackSnapshot {
            initialized: true,

            status: PlaybackStatus::Playing,

            media: Some(PlaybackMedia {
                playlist_id: "test-playlist".into(),
                media_id: 1,
                media_type: PlaybackMediaType::Live,
                title: "Example TV".into(),
            }),

            tracks: MediaTracks::from_tracks(vec![
                track(1, TrackType::Audio, true),
                track(2, TrackType::Audio, false),
                track(1, TrackType::Subtitle, false),
            ]),

            ..PlaybackSnapshot::default()
        }
    }

    #[test]
    fn engine_starts_idle() {
        let engine = PlaybackEngine::new(library_path());

        let snapshot = engine.snapshot();

        assert_eq!(snapshot.status, PlaybackStatus::Idle,);

        assert!(!snapshot.initialized);

        assert!(snapshot.media.is_none());
    }

    #[test]
    fn cloned_engine_shares_state() {
        let engine = PlaybackEngine::new(library_path());

        let clone = engine.clone();

        assert!(Arc::ptr_eq(&engine.inner, &clone.inner,));
    }

    #[test]
    fn reject_commands_without_worker() {
        let engine = PlaybackEngine::new(library_path());

        assert!(engine.play().is_err());

        assert!(engine.pause().is_err());

        assert!(engine.set_volume(50).is_err());
    }

    #[test]
    fn subscribers_receive_latest_snapshot() {
        let engine = PlaybackEngine::new(library_path());

        let mut receiver = engine.subscribe();

        {
            let mut state = engine.inner.shared.lock();

            state.machine.handle_worker_event(&PlayerWorkerEvent::Mpv {
                event: MpvEvent::PropertyChange {
                    property: MpvProperty::Volume,

                    value: MpvPropertyValue::Double(75.0),
                },
            });

            engine.inner.shared.publish(&state);
        }

        assert!(receiver.has_changed().unwrap());

        let snapshot = receiver.borrow_and_update().clone();

        assert_eq!(snapshot.volume, Some(75.0),);
    }

    #[test]
    fn obsolete_session_cannot_update_state() {
        let engine = PlaybackEngine::new(library_path());

        let old_session = {
            let mut state = engine.inner.shared.lock();

            let old_session = state.sessions.next_session();

            state.sessions.next_session();

            old_session
        };

        let (tx, rx) = std::sync::mpsc::channel();

        tx.send(PlayerWorkerEvent::FatalError {
            message: "Old session error".into(),
        })
        .unwrap();

        drop(tx);

        PlaybackEngine::consume_events(Arc::clone(&engine.inner.shared), old_session, rx);

        assert_eq!(engine.snapshot().status, PlaybackStatus::Idle,);

        assert!(engine.snapshot().error.is_none());
    }

    #[test]
    fn obsolete_session_cannot_publish_interaction() {
        let engine = PlaybackEngine::new(library_path());

        let mut receiver = engine.subscribe_interactions();

        let old_session = {
            let mut state = engine.inner.shared.lock();

            let old_session = state.sessions.next_session();

            state.sessions.next_session();

            old_session
        };

        let (tx, rx) = std::sync::mpsc::channel();

        tx.send(PlayerWorkerEvent::Mpv {
            event: MpvEvent::Interaction {
                action: PlayerInteraction::ToggleFullscreen,
            },
        })
        .unwrap();

        drop(tx);

        PlaybackEngine::consume_events(Arc::clone(&engine.inner.shared), old_session, rx);

        assert!(matches!(
            receiver.try_recv(),
            Err(broadcast::error::TryRecvError::Empty)
        ));
    }

    #[test]
    fn active_session_publishes_each_interaction() {
        let engine = PlaybackEngine::new(library_path());

        let mut receiver = engine.subscribe_interactions();

        let session = {
            let mut state = engine.inner.shared.lock();

            let session = state.sessions.next_session();

            state.machine.begin_loading(PlaybackMedia {
                playlist_id: "test-playlist".into(),
                media_id: 1,
                media_type: PlaybackMediaType::Live,
                title: "Test".into(),
            });

            state.machine.handle_worker_event(&PlayerWorkerEvent::Mpv {
                event: MpvEvent::FileLoaded,
            });

            state.machine.handle_worker_event(&PlayerWorkerEvent::Mpv {
                event: MpvEvent::PlaybackRestart,
            });

            assert!(state.machine.snapshot().status.is_active());

            session
        };

        let (tx, rx) = std::sync::mpsc::channel();

        for _ in 0..2 {
            tx.send(PlayerWorkerEvent::Mpv {
                event: MpvEvent::Interaction {
                    action: PlayerInteraction::ToggleFullscreen,
                },
            })
            .unwrap();
        }

        tx.send(PlayerWorkerEvent::Stopped).unwrap();

        PlaybackEngine::consume_events(Arc::clone(&engine.inner.shared), session, rx);

        for _ in 0..2 {
            let interaction = receiver.try_recv().unwrap();

            assert_eq!(interaction.session_id, session,);

            assert_eq!(interaction.action, PlayerInteraction::ToggleFullscreen,);
        }
    }

    #[test]
    fn engine_has_no_window_by_default() {
        let engine = PlaybackEngine::new(library_path());

        assert!(engine.window_handle().is_none());
    }

    #[test]
    fn engine_stores_window_handle() {
        let engine = PlaybackEngine::new(library_path());

        engine.set_window_handle(12345).unwrap();

        assert_eq!(engine.window_handle(), Some(12345),);
    }

    #[test]
    fn reject_null_window_handle() {
        let engine = PlaybackEngine::new(library_path());

        assert!(engine.set_window_handle(0).is_err());

        assert!(engine.window_handle().is_none());
    }

    #[test]
    fn cloned_engine_shares_window_handle() {
        let engine = PlaybackEngine::new(library_path());

        let clone = engine.clone();

        engine.set_window_handle(12345).unwrap();

        assert_eq!(clone.window_handle(), Some(12345),);
    }

    #[test]
    fn accept_existing_audio_track() {
        let snapshot = snapshot_with_tracks();

        let command = PlayerCommand::SelectAudioTrack { track_id: 2 };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_ok());
    }

    #[test]
    fn reject_unknown_audio_track() {
        let snapshot = snapshot_with_tracks();

        let command = PlayerCommand::SelectAudioTrack { track_id: 99 };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_err());
    }

    #[test]
    fn accept_existing_subtitle_track() {
        let snapshot = snapshot_with_tracks();

        let command = PlayerCommand::SelectSubtitleTrack { track_id: Some(1) };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_ok());
    }

    #[test]
    fn reject_unknown_subtitle_track() {
        let snapshot = snapshot_with_tracks();

        let command = PlayerCommand::SelectSubtitleTrack { track_id: Some(99) };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_err());
    }

    #[test]
    fn accept_disabled_subtitles() {
        let snapshot = snapshot_with_tracks();

        let command = PlayerCommand::SelectSubtitleTrack { track_id: None };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_ok());
    }

    #[test]
    fn accept_disabled_subtitles_without_tracks() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.tracks.subtitles.clear();

        let command = PlayerCommand::SelectSubtitleTrack { track_id: None };

        assert!(PlaybackEngine::validate_track_command(&snapshot, &command,).is_ok());
    }

    #[test]
    fn reject_invalid_track_ids() {
        let snapshot = snapshot_with_tracks();

        for id in [0, -1] {
            assert!(
                PlaybackEngine::validate_track_command(
                    &snapshot,
                    &PlayerCommand::SelectAudioTrack { track_id: id },
                )
                .is_err()
            );

            assert!(
                PlaybackEngine::validate_track_command(
                    &snapshot,
                    &PlayerCommand::SelectSubtitleTrack { track_id: Some(id) },
                )
                .is_err()
            );
        }
    }

    #[test]
    fn reject_selection_during_loading() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.status = PlaybackStatus::Loading;

        assert!(
            PlaybackEngine::validate_track_command(
                &snapshot,
                &PlayerCommand::SelectAudioTrack { track_id: 1 },
            )
            .is_err()
        );
    }

    #[test]
    fn reject_selection_when_stopped() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.status = PlaybackStatus::Stopped;

        assert!(
            PlaybackEngine::validate_track_command(
                &snapshot,
                &PlayerCommand::SelectAudioTrack { track_id: 1 },
            )
            .is_err()
        );
    }

    #[test]
    fn accept_selection_when_paused() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.status = PlaybackStatus::Paused;

        snapshot.paused = true;

        assert!(
            PlaybackEngine::validate_track_command(
                &snapshot,
                &PlayerCommand::SelectAudioTrack { track_id: 2 },
            )
            .is_ok()
        );
    }

    #[test]
    fn reject_selection_without_initialized_player() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.initialized = false;

        assert!(
            PlaybackEngine::validate_track_command(
                &snapshot,
                &PlayerCommand::SelectAudioTrack { track_id: 1 },
            )
            .is_err()
        );
    }

    #[test]
    fn reject_selection_without_media() {
        let mut snapshot = snapshot_with_tracks();

        snapshot.media = None;

        assert!(
            PlaybackEngine::validate_track_command(
                &snapshot,
                &PlayerCommand::SelectAudioTrack { track_id: 1 },
            )
            .is_err()
        );
    }

    #[test]
    fn reject_track_commands_without_worker() {
        let engine = PlaybackEngine::new(library_path());

        assert!(engine.select_audio_track(1).is_err());

        assert!(engine.select_subtitle_track(Some(1)).is_err());

        assert!(engine.select_subtitle_track(None).is_err());
    }

    #[test]
    fn reject_non_track_command() {
        let snapshot = snapshot_with_tracks();

        assert!(PlaybackEngine::validate_track_command(&snapshot, &PlayerCommand::Play,).is_err());
    }

    #[cfg(all(target_os = "windows", target_arch = "x86_64"))]
    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn engine_plays_video() {
        let engine = PlaybackEngine::new(library_path());

        let media = PlaybackMedia {
            playlist_id: "test-playlist".into(),
            media_id: 1,
            media_type: PlaybackMediaType::Movie,
            title: "Big Buck Bunny".into(),
        };

        let url = Url::parse("https://www.w3schools.com/html/mov_bbb.mp4").unwrap();

        let request_id = {
            let mut state = engine.inner.shared.lock();

            state.sessions.next_request()
        };

        engine.load_resolved(request_id, media, url).unwrap();

        let deadline = Instant::now() + Duration::from_secs(60);

        let mut playing = false;

        let mut ended = false;

        let mut last_revision = None;

        while Instant::now() < deadline {
            let snapshot = engine.snapshot();

            if last_revision != Some(snapshot.revision) {
                println!(
                    "[Engine] Status: {:?}, position: {:?}",
                    snapshot.status, snapshot.position,
                );

                last_revision = Some(snapshot.revision);
            }

            match snapshot.status {
                PlaybackStatus::Playing => {
                    playing = true;
                }

                PlaybackStatus::Ended => {
                    ended = true;

                    break;
                }

                PlaybackStatus::Error => {
                    panic!("Playback failed: {:?}", snapshot.error,);
                }

                _ => {}
            }

            thread::sleep(Duration::from_millis(50));
        }

        engine.shutdown_blocking().unwrap();

        assert!(playing);

        assert!(ended);
    }
}

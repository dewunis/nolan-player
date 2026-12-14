use std::{
    path::PathBuf,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
        mpsc::{self, Receiver, SyncSender, TryRecvError, TrySendError},
    },
    thread::{self, JoinHandle},
    time::{Duration, Instant},
};

use crate::player::mpv::{MpvContext, MpvError, MpvEvent};

use super::recovery::LiveRecovery;
use super::{command::PlayerCommand, event::PlayerWorkerEvent};

const COMMAND_QUEUE_SIZE: usize = 32;
const MAX_COMMANDS_PER_ITERATION: usize = 8;

const EVENT_WAIT_TIMEOUT: Duration = Duration::from_millis(50);

pub struct PlayerWorker {
    command_tx: SyncSender<PlayerCommand>,
    shutdown: Arc<AtomicBool>,
    recovery_cancelled: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}

impl PlayerWorker {
    #[cfg(test)]
    pub fn spawn(library_path: PathBuf) -> Result<(Self, Receiver<PlayerWorkerEvent>), String> {
        Self::spawn_with_window(library_path, None)
    }

    pub fn spawn_with_window(
        library_path: PathBuf,
        window_handle: Option<usize>,
    ) -> Result<(Self, Receiver<PlayerWorkerEvent>), String> {
        let (command_tx, command_rx) = mpsc::sync_channel(COMMAND_QUEUE_SIZE);

        let (event_tx, event_rx) = mpsc::channel();

        let shutdown = Arc::new(AtomicBool::new(false));

        let worker_shutdown = Arc::clone(&shutdown);
        let recovery_cancelled = Arc::new(AtomicBool::new(false));
        let worker_recovery_cancelled = Arc::clone(&recovery_cancelled);

        let thread = thread::Builder::new()
            .name("nolan-player-worker".into())
            .spawn(move || {
                Self::run(
                    library_path,
                    window_handle,
                    command_rx,
                    event_tx,
                    worker_shutdown,
                    worker_recovery_cancelled,
                );
            })
            .map_err(|error| format!("Impossible de démarrer le lecteur : {error}"))?;

        let worker = Self {
            command_tx,
            shutdown,
            recovery_cancelled,
            thread: Some(thread),
        };

        Ok((worker, event_rx))
    }

    pub fn send(&self, command: PlayerCommand) -> Result<(), String> {
        if self.shutdown.load(Ordering::Acquire) {
            return Err("Le lecteur est arrêté.".into());
        }

        match self.command_tx.try_send(command) {
            Ok(()) => Ok(()),

            Err(TrySendError::Full(_)) => Err("La file de commandes du lecteur est pleine.".into()),

            Err(TrySendError::Disconnected(_)) => Err("Le lecteur est déconnecté.".into()),
        }
    }

    fn run(
        library_path: PathBuf,
        window_handle: Option<usize>,
        command_rx: Receiver<PlayerCommand>,
        event_tx: mpsc::Sender<PlayerWorkerEvent>,
        shutdown: Arc<AtomicBool>,
        recovery_cancelled: Arc<AtomicBool>,
    ) {
        let mut context = match MpvContext::with_window(&library_path, window_handle) {
            Ok(context) => context,

            Err(error) => {
                shutdown.store(true, Ordering::Release);

                let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                    message: error.to_string(),
                });

                let _ = event_tx.send(PlayerWorkerEvent::Stopped);

                return;
            }
        };

        if let Err(error) = context.observe_default_properties() {
            shutdown.store(true, Ordering::Release);

            let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                message: error.to_string(),
            });

            drop(context);

            let _ = event_tx.send(PlayerWorkerEvent::Stopped);

            return;
        }

        let (api_major, api_minor) = context.api_version();

        if event_tx
            .send(PlayerWorkerEvent::Initialized {
                api_major,
                api_minor,
            })
            .is_err()
        {
            shutdown.store(true, Ordering::Release);

            return;
        }

        let mut recovery = LiveRecovery::default();
        'worker: while !shutdown.load(Ordering::Acquire) {
            for _ in 0..MAX_COMMANDS_PER_ITERATION {
                match command_rx.try_recv() {
                    Ok(command) => {
                        match &command {
                            PlayerCommand::Load { url, is_live } => recovery.load(url, *is_live),
                            PlayerCommand::Stop => recovery.cancel(),
                            _ => {}
                        }
                        let command_name = command.name().to_string();

                        let event = match Self::execute(&context, command) {
                            Ok(()) => PlayerWorkerEvent::CommandSucceeded {
                                command: command_name,
                            },

                            Err(error) => PlayerWorkerEvent::CommandFailed {
                                command: command_name,
                                message: error.to_string(),
                            },
                        };

                        if event_tx.send(event).is_err() {
                            break 'worker;
                        }
                    }

                    Err(TryRecvError::Empty) => {
                        break;
                    }

                    Err(TryRecvError::Disconnected) => {
                        break 'worker;
                    }
                }
            }

            if shutdown.load(Ordering::Acquire) {
                break;
            }

            if recovery_cancelled.load(Ordering::Acquire) {
                recovery.cancel();
            }
            if let Some(url) = recovery.take_due(Instant::now())
                && let Err(error) = context.load_file(url.as_str())
            {
                recovery.cancel();
                let _ = event_tx.send(PlayerWorkerEvent::CommandFailed {
                    command: "load".into(),
                    message: error.to_string(),
                });
            }

            let event = context.wait_event(EVENT_WAIT_TIMEOUT);

            if !recovery_cancelled.load(Ordering::Acquire)
                && recovery.observe(&event, Instant::now())
            {
                if event_tx.send(PlayerWorkerEvent::Reconnecting).is_err() {
                    break;
                }
                continue;
            }

            match event {
                MpvEvent::None => {}

                MpvEvent::Shutdown => {
                    let _ = event_tx.send(PlayerWorkerEvent::Mpv {
                        event: MpvEvent::Shutdown,
                    });

                    break;
                }

                MpvEvent::QueueOverflow => {
                    let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                        message: "La file d'événements MPV est saturée.".into(),
                    });

                    break;
                }

                event => {
                    if event_tx.send(PlayerWorkerEvent::Mpv { event }).is_err() {
                        break;
                    }
                }
            }
        }

        shutdown.store(true, Ordering::Release);

        drop(context);

        let _ = event_tx.send(PlayerWorkerEvent::Stopped);
    }

    fn execute(context: &MpvContext, command: PlayerCommand) -> Result<(), MpvError> {
        match command {
            PlayerCommand::Load { url, is_live } => {
                context.reset_speed()?;

                context.configure_stream(is_live)?;

                context.command(&["set", "pause", "no"])?;

                context.load_file(url.as_str())
            }

            PlayerCommand::Play => context.command(&["set", "pause", "no"]),

            PlayerCommand::Pause => context.command(&["set", "pause", "yes"]),

            PlayerCommand::Stop => context.stop(),

            PlayerCommand::SetVolume { volume, show_osd } => {
                let volume = volume.min(100).to_string();

                context.command(&[
                    if show_osd { "osd-msg-bar" } else { "no-osd" },
                    "set",
                    "volume",
                    &volume,
                ])
            }

            PlayerCommand::SetMute { muted, show_osd } => {
                let value = if muted { "yes" } else { "no" };

                context.command(&[
                    if show_osd { "osd-msg-bar" } else { "no-osd" },
                    "set",
                    "mute",
                    value,
                ])
            }

            PlayerCommand::SelectAudioTrack { track_id } => context.select_audio_track(track_id),

            PlayerCommand::SelectSubtitleTrack { track_id } => {
                context.select_subtitle_track(track_id)
            }

            PlayerCommand::SeekAbsolute { position } => context.seek_absolute(position),

            PlayerCommand::SeekRelative { offset } => context.seek_relative(offset),

            PlayerCommand::SetSpeed { speed } => context.set_speed(speed),
        }
    }

    pub fn is_running(&self) -> bool {
        !self.shutdown.load(Ordering::Acquire)
            && self
                .thread
                .as_ref()
                .is_some_and(|thread| !thread.is_finished())
    }

    pub fn cancel_recovery(&self) {
        self.recovery_cancelled.store(true, Ordering::Release);
    }

    pub fn shutdown(&mut self) -> Result<(), String> {
        self.shutdown.store(true, Ordering::Release);

        if let Some(thread) = self.thread.take() {
            thread
                .join()
                .map_err(|_| "Le thread du lecteur s'est interrompu.".to_string())?;
        }

        Ok(())
    }
}

impl Drop for PlayerWorker {
    fn drop(&mut self) {
        let _ = self.shutdown();
    }
}

#[cfg(all(test, target_os = "windows", target_arch = "x86_64"))]
mod tests {
    use super::*;

    use crate::player::mpv::{MpvEndReason, MpvProperty, MpvPropertyValue};

    use reqwest::Url;
    use std::time::Instant;

    fn library_path() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("vendor")
            .join("libmpv")
            .join("windows")
            .join("x86_64")
            .join("libmpv-2.dll")
    }

    fn start_worker() -> (PlayerWorker, Receiver<PlayerWorkerEvent>) {
        let (worker, events) = PlayerWorker::spawn(library_path()).unwrap();

        let deadline = Instant::now() + Duration::from_secs(15);

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(100)) {
                Ok(PlayerWorkerEvent::Initialized { .. }) => {
                    return (worker, events);
                }

                Ok(PlayerWorkerEvent::FatalError { message }) => {
                    panic!("{message}");
                }

                _ => {}
            }
        }

        panic!("Worker initialization timeout");
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_lifecycle() {
        let (mut worker, _events) = start_worker();

        assert!(worker.is_running());

        worker.shutdown().unwrap();

        assert!(!worker.is_running());
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_processes_commands() {
        let (mut worker, events) = start_worker();

        worker
            .send(PlayerCommand::SetVolume {
                volume: 50,
                show_osd: true,
            })
            .unwrap();

        worker
            .send(PlayerCommand::SetMute {
                muted: true,
                show_osd: true,
            })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(10);

        let mut volume_applied = false;
        let mut mute_applied = false;

        while Instant::now() < deadline {
            if let Ok(PlayerWorkerEvent::CommandSucceeded { command }) =
                events.recv_timeout(Duration::from_millis(100))
            {
                match command.as_str() {
                    "setVolume" => {
                        volume_applied = true;
                    }

                    "setMute" => {
                        mute_applied = true;
                    }

                    _ => {}
                }
            }

            if volume_applied && mute_applied {
                break;
            }
        }

        worker.shutdown().unwrap();

        assert!(volume_applied);
        assert!(mute_applied);
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn worker_plays_video() {
        let (mut worker, events) = start_worker();

        let url = Url::parse("https://www.w3schools.com/html/mov_bbb.mp4").unwrap();

        worker
            .send(PlayerCommand::Load {
                url,
                is_live: false,
            })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(60);

        let mut loaded = false;
        let mut playing = false;
        let mut ended = false;

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(100)) {
                Ok(PlayerWorkerEvent::Mpv { event }) => match event {
                    MpvEvent::FileLoaded => {
                        loaded = true;
                    }

                    MpvEvent::PlaybackRestart => {
                        playing = true;
                    }

                    MpvEvent::EndFile { reason, .. } => {
                        assert_eq!(reason, MpvEndReason::Eof,);

                        ended = true;

                        break;
                    }

                    _ => {}
                },

                Ok(PlayerWorkerEvent::FatalError { message }) => {
                    panic!("{message}");
                }

                _ => {}
            }
        }

        worker.shutdown().unwrap();

        assert!(loaded);
        assert!(playing);
        assert!(ended);
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_observes_audio_properties() {
        let (mut worker, events) = start_worker();

        worker
            .send(PlayerCommand::SetVolume {
                volume: 65,
                show_osd: false,
            })
            .unwrap();

        worker
            .send(PlayerCommand::SetMute {
                muted: true,
                show_osd: false,
            })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(10);

        let mut volume_observed = false;
        let mut mute_observed = false;

        while Instant::now() < deadline {
            if let Ok(PlayerWorkerEvent::Mpv {
                event: MpvEvent::PropertyChange { property, value },
            }) = events.recv_timeout(Duration::from_millis(100))
            {
                match (property, value) {
                    (MpvProperty::Volume, MpvPropertyValue::Double(volume))
                        if (volume - 65.0).abs() < 0.01 =>
                    {
                        volume_observed = true;
                    }

                    (MpvProperty::Mute, MpvPropertyValue::Flag(true)) => {
                        mute_observed = true;
                    }

                    _ => {}
                }
            }

            if volume_observed && mute_observed {
                break;
            }
        }

        worker.shutdown().unwrap();

        assert!(volume_observed);
        assert!(mute_observed);
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn worker_observes_media_tracks() {
        let (mut worker, events) = start_worker();

        let url = Url::parse("https://www.w3schools.com/html/mov_bbb.mp4").unwrap();

        worker
            .send(PlayerCommand::Load {
                url,
                is_live: false,
            })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(30);

        let mut tracks_observed = false;

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(100)) {
                Ok(PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::PropertyChange {
                            property: MpvProperty::TrackList,
                            value: MpvPropertyValue::Tracks(tracks),
                        },
                }) => {
                    if !tracks.audio.is_empty() {
                        tracks_observed = true;

                        println!(
                            "Tracks: {}",
                            serde_json::to_string_pretty(&tracks,).unwrap(),
                        );

                        break;
                    }
                }

                Ok(PlayerWorkerEvent::FatalError { message }) => {
                    panic!("{message}");
                }

                Ok(PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::EndFile {
                            reason: MpvEndReason::Error,
                            error_message,
                            ..
                        },
                }) => {
                    panic!("Playback failed: {:?}", error_message,);
                }

                _ => {}
            }
        }

        worker.shutdown().unwrap();

        assert!(tracks_observed);
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn worker_selects_audio_track() {
        let (mut worker, events) = start_worker();

        let url = Url::parse("https://www.w3schools.com/html/mov_bbb.mp4").unwrap();

        worker
            .send(PlayerCommand::Load {
                url,
                is_live: false,
            })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(30);

        let mut track_id = None;

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(100)) {
                Ok(PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::PropertyChange {
                            property: MpvProperty::TrackList,
                            value: MpvPropertyValue::Tracks(tracks),
                        },
                }) => {
                    if let Some(track) = tracks.audio.first() {
                        track_id = Some(track.id);

                        break;
                    }
                }

                Ok(PlayerWorkerEvent::FatalError { message }) => {
                    panic!("{message}");
                }

                _ => {}
            }
        }

        let track_id = track_id.expect("No audio track detected");

        worker
            .send(PlayerCommand::SelectAudioTrack { track_id })
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(10);

        let mut selected = false;

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(100)) {
                Ok(PlayerWorkerEvent::CommandSucceeded { command })
                    if command == "selectAudioTrack" =>
                {
                    selected = true;

                    break;
                }

                Ok(PlayerWorkerEvent::CommandFailed { command, message })
                    if command == "selectAudioTrack" =>
                {
                    panic!("{message}");
                }

                _ => {}
            }
        }

        worker.shutdown().unwrap();

        assert!(selected);
    }
}

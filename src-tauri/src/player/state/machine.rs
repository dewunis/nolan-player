use crate::player::{
    mpv::{MpvEndReason, MpvEvent},
    worker::PlayerWorkerEvent,
};

use super::{
    snapshot::{PlaybackError, PlaybackMedia, PlaybackSnapshot},
    status::PlaybackStatus,
};

#[derive(Default)]
pub struct PlaybackStateMachine {
    snapshot: PlaybackSnapshot,
}

impl PlaybackStateMachine {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn snapshot(&self) -> &PlaybackSnapshot {
        &self.snapshot
    }

    pub fn begin_loading(&mut self, media: PlaybackMedia) {
        self.snapshot.media = Some(media);

        self.snapshot.status = PlaybackStatus::Loading;

        self.snapshot.paused = false;
        self.snapshot.buffering = false;

        self.snapshot.position = None;
        self.snapshot.duration = None;

        self.snapshot.error = None;

        self.touch();
    }

    pub fn handle_worker_event(&mut self, event: &PlayerWorkerEvent) -> bool {
        match event {
            PlayerWorkerEvent::Initialized { .. } => {
                self.snapshot.initialized = true;
            }

            PlayerWorkerEvent::Mpv { event } => {
                return self.handle_mpv_event(event);
            }

            PlayerWorkerEvent::CommandSucceeded { .. } => {
                // Command acceptance does not confirm
                // the actual playback state.
                return false;
            }

            PlayerWorkerEvent::CommandFailed { command, message } => {
                if command == "load" {
                    self.set_error(None, message.clone());
                } else {
                    return false;
                }
            }

            PlayerWorkerEvent::FatalError { message } => {
                self.snapshot.initialized = false;

                self.set_error(None, message.clone());
            }

            PlayerWorkerEvent::Stopped => {
                self.snapshot.initialized = false;
                self.snapshot.paused = false;
                self.snapshot.buffering = false;

                // Preserve fatal errors after shutdown.
                if self.snapshot.status != PlaybackStatus::Error {
                    self.snapshot.status = PlaybackStatus::Stopped;
                }
            }
        }

        self.touch();

        true
    }

    pub fn handle_mpv_event(&mut self, event: &MpvEvent) -> bool {
        match event {
            MpvEvent::StartFile => {
                self.snapshot.status = PlaybackStatus::Loading;

                self.snapshot.paused = false;
                self.snapshot.buffering = false;
                self.snapshot.position = None;
                self.snapshot.duration = None;
                self.snapshot.error = None;
            }

            MpvEvent::FileLoaded => {
                self.snapshot.status = PlaybackStatus::Ready;
            }

            MpvEvent::PlaybackRestart => {
                if !self.snapshot.status.is_active() {
                    return false;
                }

                self.snapshot.buffering = false;

                self.update_playback_status();
            }

            MpvEvent::EndFile {
                reason,
                error_code,
                error_message,
                ..
            } => {
                self.snapshot.paused = false;
                self.snapshot.buffering = false;

                match reason {
                    MpvEndReason::Eof => {
                        self.snapshot.status = PlaybackStatus::Ended;
                    }

                    MpvEndReason::Stop => {
                        self.snapshot.status = PlaybackStatus::Stopped;
                    }

                    MpvEndReason::Quit => {
                        self.snapshot.status = PlaybackStatus::Stopped;
                    }

                    MpvEndReason::Redirect => {
                        self.snapshot.status = PlaybackStatus::Loading;
                    }

                    MpvEndReason::Error => {
                        self.set_error(
                            *error_code,
                            error_message
                                .clone()
                                .unwrap_or_else(|| "Impossible de lire le média.".to_string()),
                        );
                    }

                    MpvEndReason::Unknown(_) => {
                        self.set_error(None, "La lecture s'est interrompue.".to_string());
                    }
                }
            }

            MpvEvent::Shutdown => {
                self.snapshot.initialized = false;
                self.snapshot.paused = false;
                self.snapshot.buffering = false;

                if self.snapshot.status != PlaybackStatus::Error {
                    self.snapshot.status = PlaybackStatus::Stopped;
                }
            }

            MpvEvent::QueueOverflow => {
                self.set_error(
                    None,
                    "La file d'événements du lecteur est saturée.".to_string(),
                );
            }

            _ => {
                return false;
            }
        }

        self.touch();

        true
    }

    pub fn update_paused(&mut self, paused: bool) -> bool {
        if self.snapshot.paused == paused {
            return false;
        }

        self.snapshot.paused = paused;

        self.update_playback_status_if_started();

        self.touch();

        true
    }

    pub fn update_buffering(&mut self, buffering: bool) -> bool {
        if self.snapshot.buffering == buffering {
            return false;
        }

        self.snapshot.buffering = buffering;

        self.update_playback_status_if_started();

        self.touch();

        true
    }

    pub fn update_volume(&mut self, volume: f64) -> bool {
        if !volume.is_finite() {
            return false;
        }

        let volume = volume.max(0.0);

        if self.snapshot.volume == Some(volume) {
            return false;
        }

        self.snapshot.volume = Some(volume);

        self.touch();

        true
    }

    pub fn update_muted(&mut self, muted: bool) -> bool {
        if self.snapshot.muted == Some(muted) {
            return false;
        }

        self.snapshot.muted = Some(muted);

        self.touch();

        true
    }

    pub fn update_position(&mut self, position: Option<f64>) -> bool {
        let position = position.filter(|value| value.is_finite() && *value >= 0.0);

        if self.snapshot.position == position {
            return false;
        }

        self.snapshot.position = position;

        self.touch();

        true
    }

    pub fn update_duration(&mut self, duration: Option<f64>) -> bool {
        let duration = duration.filter(|value| value.is_finite() && *value >= 0.0);

        if self.snapshot.duration == duration {
            return false;
        }

        self.snapshot.duration = duration;

        self.touch();

        true
    }

    fn update_playback_status_if_started(&mut self) {
        if matches!(
            self.snapshot.status,
            PlaybackStatus::Playing | PlaybackStatus::Paused | PlaybackStatus::Buffering
        ) {
            self.update_playback_status();
        }
    }

    fn update_playback_status(&mut self) {
        self.snapshot.status = if self.snapshot.paused {
            PlaybackStatus::Paused
        } else if self.snapshot.buffering {
            PlaybackStatus::Buffering
        } else {
            PlaybackStatus::Playing
        };
    }

    fn set_error(&mut self, code: Option<i32>, message: String) {
        self.snapshot.status = PlaybackStatus::Error;

        self.snapshot.paused = false;
        self.snapshot.buffering = false;

        self.snapshot.error = Some(PlaybackError { code, message });
    }

    pub fn reset(&mut self) {
        let revision = self.snapshot.revision;

        let initialized = self.snapshot.initialized;

        let volume = self.snapshot.volume;
        let muted = self.snapshot.muted;

        self.snapshot = PlaybackSnapshot::default();

        self.snapshot.revision = revision;
        self.snapshot.initialized = initialized;

        self.snapshot.volume = volume;
        self.snapshot.muted = muted;

        self.touch();
    }

    fn touch(&mut self) {
        self.snapshot.revision = self.snapshot.revision.saturating_add(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::player::models::PlaybackMediaType;

    fn media() -> PlaybackMedia {
        PlaybackMedia {
            playlist_id: "playlist-1".into(),
            media_id: 1250,
            media_type: PlaybackMediaType::Live,
            title: "Example TV".into(),
        }
    }

    fn playing_machine() -> PlaybackStateMachine {
        let mut machine = PlaybackStateMachine::new();

        machine.handle_worker_event(&PlayerWorkerEvent::Initialized {
            api_major: 2,
            api_minor: 7,
        });

        machine.begin_loading(media());

        machine.handle_mpv_event(&MpvEvent::StartFile);

        machine.handle_mpv_event(&MpvEvent::FileLoaded);

        machine.handle_mpv_event(&MpvEvent::PlaybackRestart);

        machine
    }

    #[test]
    fn initial_state_is_idle() {
        let machine = PlaybackStateMachine::new();

        assert_eq!(machine.snapshot().status, PlaybackStatus::Idle,);

        assert!(!machine.snapshot().initialized);

        assert!(machine.snapshot().media.is_none());

        assert!(machine.snapshot().error.is_none());

        assert_eq!(machine.snapshot().revision, 0,);
    }

    #[test]
    fn worker_initialization() {
        let mut machine = PlaybackStateMachine::new();

        machine.handle_worker_event(&PlayerWorkerEvent::Initialized {
            api_major: 2,
            api_minor: 7,
        });

        assert!(machine.snapshot().initialized);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Idle,);
    }

    #[test]
    fn begin_loading_media() {
        let mut machine = PlaybackStateMachine::new();

        machine.begin_loading(media());

        assert_eq!(machine.snapshot().status, PlaybackStatus::Loading,);

        assert_eq!(machine.snapshot().media.as_ref().unwrap().media_id, 1250,);
    }

    #[test]
    fn loading_ready_playing_transition() {
        let mut machine = PlaybackStateMachine::new();

        machine.begin_loading(media());

        machine.handle_mpv_event(&MpvEvent::StartFile);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Loading,);

        machine.handle_mpv_event(&MpvEvent::FileLoaded);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Ready,);

        machine.handle_mpv_event(&MpvEvent::PlaybackRestart);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn pause_and_resume() {
        let mut machine = playing_machine();

        machine.update_paused(true);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Paused,);

        machine.update_paused(false);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn buffering_and_recovery() {
        let mut machine = playing_machine();

        machine.update_buffering(true);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Buffering,);

        machine.update_buffering(false);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn pause_has_priority_over_buffering() {
        let mut machine = playing_machine();

        machine.update_buffering(true);
        machine.update_paused(true);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Paused,);

        machine.update_paused(false);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Buffering,);

        machine.update_buffering(false);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn playback_end() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::EndFile {
            reason: MpvEndReason::Eof,
            error_code: None,
            error_message: None,
            playlist_entry_id: 1,
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Ended,);
    }

    #[test]
    fn playback_stop() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::EndFile {
            reason: MpvEndReason::Stop,
            error_code: None,
            error_message: None,
            playlist_entry_id: 1,
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Stopped,);
    }

    #[test]
    fn playback_error() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::EndFile {
            reason: MpvEndReason::Error,
            error_code: Some(-13),
            error_message: Some("Loading failed".into()),
            playlist_entry_id: 1,
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Error,);

        let error = machine.snapshot().error.as_ref().unwrap();

        assert_eq!(error.code, Some(-13));

        assert_eq!(error.message, "Loading failed",);
    }

    #[test]
    fn fatal_error_survives_worker_shutdown() {
        let mut machine = playing_machine();

        machine.handle_worker_event(&PlayerWorkerEvent::FatalError {
            message: "Worker failed".into(),
        });

        machine.handle_worker_event(&PlayerWorkerEvent::Stopped);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Error,);

        assert!(!machine.snapshot().initialized);

        assert!(machine.snapshot().error.is_some());
    }

    #[test]
    fn command_success_does_not_start_playback() {
        let mut machine = PlaybackStateMachine::new();

        machine.begin_loading(media());

        let changed = machine.handle_worker_event(&PlayerWorkerEvent::CommandSucceeded {
            command: "load".into(),
        });

        assert!(!changed);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Loading,);
    }

    #[test]
    fn reset_preserves_audio_settings() {
        let mut machine = playing_machine();

        machine.update_volume(50.0);
        machine.update_muted(true);

        machine.reset();

        assert_eq!(machine.snapshot().status, PlaybackStatus::Idle,);

        assert_eq!(machine.snapshot().volume, Some(50.0),);

        assert_eq!(machine.snapshot().muted, Some(true),);

        assert!(machine.snapshot().initialized);

        assert!(machine.snapshot().media.is_none());
    }

    #[test]
    fn revision_only_changes_on_property_update() {
        let mut machine = playing_machine();

        machine.update_volume(50.0);

        let revision = machine.snapshot().revision;

        let changed = machine.update_volume(50.0);

        assert!(!changed);

        assert_eq!(machine.snapshot().revision, revision,);

        machine.update_volume(75.0);

        assert!(machine.snapshot().revision > revision);
    }

    #[test]
    fn reject_non_finite_playback_properties() {
        let mut machine = playing_machine();

        assert!(!machine.update_volume(f64::NAN));

        machine.update_duration(Some(f64::INFINITY));

        machine.update_position(Some(-10.0));

        assert!(machine.snapshot().volume.is_none());

        assert!(machine.snapshot().duration.is_none());

        assert!(machine.snapshot().position.is_none());
    }
}

use crate::player::{
    mpv::{MediaTracks, MpvEndReason, MpvEvent, MpvProperty, MpvPropertyValue},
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
        self.snapshot.reconnecting = false;

        self.snapshot.paused = false;
        self.snapshot.buffering = false;

        self.clear_media_properties();

        self.snapshot.error = None;

        self.touch();
    }

    pub fn handle_worker_event(&mut self, event: &PlayerWorkerEvent) -> bool {
        match event {
            PlayerWorkerEvent::Reconnecting => {
                self.snapshot.reconnecting = true;
                self.snapshot.status = PlaybackStatus::Loading;
                self.snapshot.error = None;
            }
            PlayerWorkerEvent::Initialized { .. } => {
                self.snapshot.initialized = true;
            }

            PlayerWorkerEvent::Mpv { event } => {
                return self.handle_mpv_event(event);
            }

            PlayerWorkerEvent::CommandSucceeded { command } if command == "stop" => {
                self.handle_end_file(&MpvEndReason::Stop, None, None);
            }
            PlayerWorkerEvent::CommandSucceeded { .. } => {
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
                self.handle_worker_shutdown();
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

                self.clear_media_properties();

                self.snapshot.error = None;
            }

            MpvEvent::FileLoaded => {
                self.snapshot.status = PlaybackStatus::Ready;
            }

            MpvEvent::PlaybackRestart => {
                self.snapshot.reconnecting = false;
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
                self.handle_end_file(reason, *error_code, error_message.as_deref());
            }

            MpvEvent::PropertyChange { property, value } => {
                return self.handle_property_change(*property, value);
            }

            MpvEvent::Shutdown => {
                self.handle_worker_shutdown();
            }

            MpvEvent::QueueOverflow => {
                self.set_error(
                    None,
                    "La file d'événements du lecteur est saturée.".to_string(),
                );
            }

            MpvEvent::Interaction { .. } => {
                return false;
            }

            _ => {
                return false;
            }
        }

        self.touch();

        true
    }

    fn handle_end_file(
        &mut self,
        reason: &MpvEndReason,
        error_code: Option<i32>,
        error_message: Option<&str>,
    ) {
        self.snapshot.reconnecting = false;
        self.snapshot.paused = false;
        self.snapshot.buffering = false;
        self.snapshot.seekable = None;

        self.snapshot.tracks = MediaTracks::default();

        match reason {
            MpvEndReason::Eof => {
                self.snapshot.status = PlaybackStatus::Ended;
            }

            MpvEndReason::Stop | MpvEndReason::Quit => {
                self.snapshot.status = PlaybackStatus::Stopped;
            }

            MpvEndReason::Redirect => {
                self.snapshot.status = PlaybackStatus::Loading;

                self.clear_media_properties();
            }

            MpvEndReason::Error => {
                self.set_error(
                    error_code,
                    error_message
                        .unwrap_or("Impossible de lire le média.")
                        .to_string(),
                );
            }

            MpvEndReason::Unknown(_) => {
                self.set_error(None, "La lecture s'est interrompue.".to_string());
            }
        }
    }

    fn handle_worker_shutdown(&mut self) {
        self.snapshot.reconnecting = false;
        self.snapshot.initialized = false;

        self.snapshot.paused = false;
        self.snapshot.buffering = false;

        self.clear_media_properties();

        if self.snapshot.status != PlaybackStatus::Error {
            self.snapshot.status = PlaybackStatus::Stopped;
        }
    }

    fn handle_property_change(&mut self, property: MpvProperty, value: &MpvPropertyValue) -> bool {
        match (property, value) {
            (MpvProperty::Pause, MpvPropertyValue::Flag(value)) => self.update_paused(*value),

            (MpvProperty::PausedForCache, MpvPropertyValue::Flag(value)) => {
                self.update_buffering(*value)
            }

            (MpvProperty::Volume, MpvPropertyValue::Double(value)) => self.update_volume(*value),

            (MpvProperty::Mute, MpvPropertyValue::Flag(value)) => self.update_muted(*value),

            (MpvProperty::TimePos, MpvPropertyValue::Double(value)) => {
                self.update_position(Some(*value))
            }

            (MpvProperty::TimePos, MpvPropertyValue::Unavailable) => self.update_position(None),

            (MpvProperty::Duration, MpvPropertyValue::Double(value)) => {
                self.update_duration(Some(*value))
            }

            (MpvProperty::Duration, MpvPropertyValue::Unavailable) => self.update_duration(None),

            (MpvProperty::Seekable, MpvPropertyValue::Flag(value)) => {
                self.update_seekable(Some(*value))
            }

            (MpvProperty::Seekable, MpvPropertyValue::Unavailable) => self.update_seekable(None),

            (MpvProperty::Speed, MpvPropertyValue::Double(value)) => {
                self.update_speed(Some(*value))
            }

            (MpvProperty::Speed, MpvPropertyValue::Unavailable) => self.update_speed(None),

            (MpvProperty::TrackList, MpvPropertyValue::Tracks(tracks)) => {
                if !self.snapshot.status.is_active() {
                    return false;
                }

                self.update_tracks(tracks.clone())
            }

            (MpvProperty::TrackList, MpvPropertyValue::Unavailable) => self.clear_tracks(),

            (MpvProperty::PausedForCache, MpvPropertyValue::Unavailable) => {
                self.update_buffering(false)
            }

            (MpvProperty::Volume, MpvPropertyValue::Unavailable) => {
                if self.snapshot.volume.is_none() {
                    return false;
                }

                self.snapshot.volume = None;

                self.touch();

                true
            }

            (MpvProperty::Mute, MpvPropertyValue::Unavailable) => {
                if self.snapshot.muted.is_none() {
                    return false;
                }

                self.snapshot.muted = None;

                self.touch();

                true
            }

            _ => false,
        }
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

    pub fn update_seekable(&mut self, seekable: Option<bool>) -> bool {
        if self.snapshot.seekable == seekable {
            return false;
        }

        self.snapshot.seekable = seekable;

        self.touch();

        true
    }

    pub fn update_speed(&mut self, speed: Option<f64>) -> bool {
        let speed = speed.filter(|value| value.is_finite() && *value > 0.0);

        if self.snapshot.speed == speed {
            return false;
        }

        self.snapshot.speed = speed;

        self.touch();

        true
    }

    pub fn update_tracks(&mut self, tracks: MediaTracks) -> bool {
        if self.snapshot.tracks == tracks {
            return false;
        }

        self.snapshot.tracks = tracks;

        self.touch();

        true
    }

    pub fn clear_tracks(&mut self) -> bool {
        self.update_tracks(MediaTracks::default())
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

    fn clear_media_properties(&mut self) {
        self.snapshot.position = None;
        self.snapshot.duration = None;
        self.snapshot.seekable = None;

        self.snapshot.tracks = MediaTracks::default();
    }

    fn set_error(&mut self, code: Option<i32>, message: String) {
        self.snapshot.reconnecting = false;
        self.snapshot.status = PlaybackStatus::Error;

        self.snapshot.paused = false;
        self.snapshot.buffering = false;

        self.clear_media_properties();

        self.snapshot.error = Some(PlaybackError { code, message });
    }

    #[cfg(test)]
    pub fn reset(&mut self) {
        let revision = self.snapshot.revision;
        let initialized = self.snapshot.initialized;

        let volume = self.snapshot.volume;
        let muted = self.snapshot.muted;
        let speed = self.snapshot.speed;

        self.snapshot = PlaybackSnapshot::default();

        self.snapshot.revision = revision;
        self.snapshot.initialized = initialized;

        self.snapshot.volume = volume;
        self.snapshot.muted = muted;
        self.snapshot.speed = speed;

        self.touch();
    }

    fn touch(&mut self) {
        self.snapshot.revision = self.snapshot.revision.saturating_add(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::player::{
        models::PlaybackMediaType,
        mpv::{MediaTrack, TrackType, interactions::PlayerInteraction},
    };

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

    fn sample_tracks() -> MediaTracks {
        MediaTracks::from_tracks(vec![
            track(1, TrackType::Audio, true),
            track(2, TrackType::Audio, false),
            track(1, TrackType::Subtitle, false),
        ])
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

        assert_eq!(error.code, Some(-13),);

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
    fn stop_acknowledgement_cancels_recovery_without_an_active_file() {
        let mut machine = playing_machine();
        machine.handle_worker_event(&PlayerWorkerEvent::Reconnecting);
        assert!(machine.snapshot().reconnecting);
        machine.handle_worker_event(&PlayerWorkerEvent::CommandSucceeded {
            command: "stop".into(),
        });
        assert!(!machine.snapshot().reconnecting);
        assert_eq!(machine.snapshot().status, PlaybackStatus::Stopped);
    }

    #[test]
    fn reset_preserves_audio_settings() {
        let mut machine = playing_machine();

        machine.update_volume(50.0);
        machine.update_muted(true);
        machine.update_speed(Some(1.5));

        machine.reset();

        assert_eq!(machine.snapshot().status, PlaybackStatus::Idle,);

        assert_eq!(machine.snapshot().volume, Some(50.0),);

        assert_eq!(machine.snapshot().muted, Some(true),);

        assert_eq!(machine.snapshot().speed, Some(1.5),);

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

        machine.update_speed(Some(-1.0));

        assert!(machine.snapshot().volume.is_none());
        assert!(machine.snapshot().duration.is_none());
        assert!(machine.snapshot().position.is_none());
        assert!(machine.snapshot().speed.is_none());
    }

    #[test]
    fn observed_volume_updates_snapshot() {
        let mut machine = playing_machine();

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Volume,
            value: MpvPropertyValue::Double(65.0),
        });

        assert!(changed);

        assert_eq!(machine.snapshot().volume, Some(65.0),);
    }

    #[test]
    fn observed_pause_updates_status() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Pause,
            value: MpvPropertyValue::Flag(true),
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Paused,);

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Pause,
            value: MpvPropertyValue::Flag(false),
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn observed_buffering_updates_status() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::PausedForCache,
            value: MpvPropertyValue::Flag(true),
        });

        assert_eq!(machine.snapshot().status, PlaybackStatus::Buffering,);
    }

    #[test]
    fn unavailable_duration_clears_snapshot() {
        let mut machine = playing_machine();

        machine.update_duration(Some(7200.0));

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Duration,
            value: MpvPropertyValue::Unavailable,
        });

        assert!(machine.snapshot().duration.is_none());
    }

    #[test]
    fn observed_seekable_updates_snapshot() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Seekable,
            value: MpvPropertyValue::Flag(true),
        });

        assert_eq!(machine.snapshot().seekable, Some(true),);
    }

    #[test]
    fn observed_speed_updates_snapshot() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Speed,
            value: MpvPropertyValue::Double(1.5),
        });

        assert_eq!(machine.snapshot().speed, Some(1.5),);
    }

    #[test]
    fn invalid_property_type_is_ignored() {
        let mut machine = playing_machine();

        let revision = machine.snapshot().revision;

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::Volume,
            value: MpvPropertyValue::Flag(true),
        });

        assert!(!changed);

        assert_eq!(machine.snapshot().revision, revision,);
    }

    #[test]
    fn native_interactions_do_not_modify_snapshot() {
        let mut machine = playing_machine();

        machine.update_volume(65.0);
        machine.update_position(Some(120.0));

        let revision = machine.snapshot().revision;

        let interactions = [
            PlayerInteraction::ToggleFullscreen,
            PlayerInteraction::ExitFullscreen,
            PlayerInteraction::TogglePip,
        ];

        for action in interactions {
            let changed = machine.handle_worker_event(&PlayerWorkerEvent::Mpv {
                event: MpvEvent::Interaction { action },
            });

            assert!(!changed);

            assert_eq!(machine.snapshot().revision, revision,);

            assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);

            assert_eq!(machine.snapshot().volume, Some(65.0),);

            assert_eq!(machine.snapshot().position, Some(120.0),);

            assert!(!machine.snapshot().paused);
            assert!(!machine.snapshot().buffering);
            assert!(machine.snapshot().initialized);
            assert!(machine.snapshot().error.is_none());

            assert_eq!(machine.snapshot().media.as_ref().unwrap().media_id, 1250,);
        }
    }

    #[test]
    fn observed_tracks_update_snapshot() {
        let mut machine = playing_machine();

        let tracks = sample_tracks();

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Tracks(tracks.clone()),
        });

        assert!(changed);

        assert_eq!(machine.snapshot().tracks, tracks,);
    }

    #[test]
    fn identical_tracks_do_not_change_revision() {
        let mut machine = playing_machine();

        let tracks = sample_tracks();

        machine.update_tracks(tracks.clone());

        let revision = machine.snapshot().revision;

        let changed = machine.update_tracks(tracks);

        assert!(!changed);

        assert_eq!(machine.snapshot().revision, revision,);
    }

    #[test]
    fn audio_selection_updates_snapshot() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        let mut tracks = sample_tracks();

        tracks.audio[0].selected = false;
        tracks.audio[1].selected = true;

        let revision = machine.snapshot().revision;

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Tracks(tracks),
        });

        assert!(changed);

        assert_eq!(machine.snapshot().tracks.selected_audio(), Some(2),);

        assert!(machine.snapshot().revision > revision);

        assert_eq!(machine.snapshot().status, PlaybackStatus::Playing,);
    }

    #[test]
    fn subtitle_selection_updates_snapshot() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        let mut tracks = sample_tracks();

        tracks.subtitles[0].selected = true;

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Tracks(tracks),
        });

        assert_eq!(machine.snapshot().tracks.selected_subtitle(), Some(1),);
    }

    #[test]
    fn disabled_subtitles_update_snapshot() {
        let mut machine = playing_machine();

        let mut tracks = sample_tracks();

        tracks.subtitles[0].selected = true;

        machine.update_tracks(tracks);

        machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Tracks(sample_tracks()),
        });

        assert_eq!(machine.snapshot().tracks.selected_subtitle(), None,);

        assert_eq!(machine.snapshot().tracks.subtitles.len(), 1,);
    }

    #[test]
    fn new_media_clears_previous_tracks() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        machine.begin_loading(PlaybackMedia {
            playlist_id: "playlist-1".into(),
            media_id: 2000,
            media_type: PlaybackMediaType::Live,
            title: "Another TV".into(),
        });

        assert!(machine.snapshot().tracks.is_empty());
    }

    #[test]
    fn unavailable_tracks_clear_snapshot() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Unavailable,
        });

        assert!(changed);

        assert!(machine.snapshot().tracks.is_empty());
    }

    #[test]
    fn worker_shutdown_clears_tracks() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        machine.handle_worker_event(&PlayerWorkerEvent::Stopped);

        assert!(machine.snapshot().tracks.is_empty());
    }

    #[test]
    fn playback_error_clears_tracks() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        machine.handle_worker_event(&PlayerWorkerEvent::FatalError {
            message: "Playback failed".into(),
        });

        assert!(machine.snapshot().tracks.is_empty());
    }

    #[test]
    fn stopped_playback_ignores_track_updates() {
        let mut machine = playing_machine();

        machine.handle_mpv_event(&MpvEvent::EndFile {
            reason: MpvEndReason::Stop,
            error_code: None,
            error_message: None,
            playlist_entry_id: 1,
        });

        let revision = machine.snapshot().revision;

        let changed = machine.handle_mpv_event(&MpvEvent::PropertyChange {
            property: MpvProperty::TrackList,
            value: MpvPropertyValue::Tracks(sample_tracks()),
        });

        assert!(!changed);

        assert!(machine.snapshot().tracks.is_empty());

        assert_eq!(machine.snapshot().revision, revision,);
    }

    #[test]
    fn reset_clears_tracks() {
        let mut machine = playing_machine();

        machine.update_tracks(sample_tracks());

        machine.reset();

        assert!(machine.snapshot().tracks.is_empty());
    }
}

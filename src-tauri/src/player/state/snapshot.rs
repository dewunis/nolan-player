use serde::Serialize;

use crate::player::{models::PlaybackMediaType, mpv::MediaTracks};

use super::status::PlaybackStatus;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackMedia {
    pub playlist_id: String,
    pub media_id: i64,
    pub media_type: PlaybackMediaType,
    pub title: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackError {
    pub code: Option<i32>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackSnapshot {
    pub initialized: bool,

    pub status: PlaybackStatus,

    pub media: Option<PlaybackMedia>,

    pub paused: bool,

    pub buffering: bool,
    pub reconnecting: bool,

    pub volume: Option<f64>,

    pub muted: Option<bool>,

    pub position: Option<f64>,

    pub duration: Option<f64>,

    pub seekable: Option<bool>,

    pub speed: Option<f64>,

    pub tracks: MediaTracks,

    pub error: Option<PlaybackError>,

    pub revision: u64,
}

impl Default for PlaybackSnapshot {
    fn default() -> Self {
        Self {
            initialized: false,

            status: PlaybackStatus::Idle,

            media: None,

            paused: false,
            buffering: false,
            reconnecting: false,

            volume: None,
            muted: None,

            position: None,
            duration: None,

            seekable: None,
            speed: None,

            tracks: MediaTracks::default(),

            error: None,

            revision: 0,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_snapshot_has_no_tracks() {
        let snapshot = PlaybackSnapshot::default();

        assert!(snapshot.tracks.audio.is_empty());
        assert!(snapshot.tracks.subtitles.is_empty());
    }

    #[test]
    fn snapshot_serializes_empty_tracks() {
        let snapshot = PlaybackSnapshot::default();

        let value = serde_json::to_value(snapshot).unwrap();

        assert_eq!(value["tracks"]["audio"], serde_json::json!([]),);

        assert_eq!(value["tracks"]["subtitles"], serde_json::json!([]),);
    }
}

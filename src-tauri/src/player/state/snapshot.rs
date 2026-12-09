use serde::Serialize;

use crate::player::models::PlaybackMediaType;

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

    pub volume: Option<f64>,

    pub muted: Option<bool>,

    pub position: Option<f64>,

    pub duration: Option<f64>,

    pub seekable: Option<bool>,

    pub speed: Option<f64>,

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

            volume: None,
            muted: None,

            position: None,
            duration: None,

            seekable: None,
            speed: None,

            error: None,

            revision: 0,
        }
    }
}

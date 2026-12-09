use super::interactions::PlayerInteraction;
use super::properties::{MpvProperty, MpvPropertyValue};
use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum MpvEndReason {
    Eof,
    Stop,
    Quit,
    Error,
    Redirect,
    Unknown(i32),
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum MpvEvent {
    None,

    Shutdown,

    StartFile,

    FileLoaded,

    PlaybackRestart,

    EndFile {
        reason: MpvEndReason,
        error_code: Option<i32>,
        error_message: Option<String>,
        playlist_entry_id: i64,
    },

    PropertyChange {
        property: MpvProperty,
        value: MpvPropertyValue,
    },

    Interaction {
        action: PlayerInteraction,
    },
    VideoReconfig,

    AudioReconfig,

    Seek,

    QueueOverflow,

    Unknown {
        event_id: i32,
    },
}

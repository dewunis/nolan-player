use serde::Serialize;

use crate::player::mpv::MpvEvent;

#[derive(Debug, Clone, Serialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum PlayerWorkerEvent {
    Reconnecting,
    Initialized { api_major: u32, api_minor: u32 },

    CommandSucceeded { command: String },

    CommandFailed { command: String, message: String },

    Mpv { event: MpvEvent },

    FatalError { message: String },

    Stopped,
}

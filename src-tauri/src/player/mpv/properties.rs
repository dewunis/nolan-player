use std::ffi::c_int;

use serde::Serialize;

use super::bindings::{MPV_FORMAT_DOUBLE, MPV_FORMAT_FLAG};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[repr(u64)]
#[serde(rename_all = "camelCase")]
pub enum MpvProperty {
    Pause = 1,
    PausedForCache = 2,
    Volume = 3,
    Mute = 4,
    TimePos = 5,
    Duration = 6,
    Seekable = 7,
    Speed = 8,
}

impl MpvProperty {
    pub const ALL: [Self; 8] = [
        Self::Pause,
        Self::PausedForCache,
        Self::Volume,
        Self::Mute,
        Self::TimePos,
        Self::Duration,
        Self::Seekable,
        Self::Speed,
    ];

    pub fn id(self) -> u64 {
        self as u64
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Pause => "pause",
            Self::PausedForCache => "paused-for-cache",
            Self::Volume => "volume",
            Self::Mute => "mute",
            Self::TimePos => "time-pos",
            Self::Duration => "duration",
            Self::Seekable => "seekable",
            Self::Speed => "speed",
        }
    }

    pub fn format(self) -> c_int {
        match self {
            Self::Pause | Self::PausedForCache | Self::Mute | Self::Seekable => MPV_FORMAT_FLAG,

            Self::Volume | Self::TimePos | Self::Duration | Self::Speed => MPV_FORMAT_DOUBLE,
        }
    }

    pub fn from_id(id: u64) -> Option<Self> {
        match id {
            1 => Some(Self::Pause),
            2 => Some(Self::PausedForCache),
            3 => Some(Self::Volume),
            4 => Some(Self::Mute),
            5 => Some(Self::TimePos),
            6 => Some(Self::Duration),
            7 => Some(Self::Seekable),
            8 => Some(Self::Speed),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "type", content = "value", rename_all = "camelCase")]
pub enum MpvPropertyValue {
    Flag(bool),
    Double(f64),
    Unavailable,
}

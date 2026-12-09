use std::ffi::c_int;

use serde::Serialize;

use super::{
    bindings::{MPV_FORMAT_DOUBLE, MPV_FORMAT_FLAG, MPV_FORMAT_NODE},
    tracks::MediaTracks,
};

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
    TrackList = 9,
}

impl MpvProperty {
    pub const ALL: [Self; 9] = [
        Self::Pause,
        Self::PausedForCache,
        Self::Volume,
        Self::Mute,
        Self::TimePos,
        Self::Duration,
        Self::Seekable,
        Self::Speed,
        Self::TrackList,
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
            Self::TrackList => "track-list",
        }
    }

    pub fn format(self) -> c_int {
        match self {
            Self::Pause | Self::PausedForCache | Self::Mute | Self::Seekable => MPV_FORMAT_FLAG,

            Self::Volume | Self::TimePos | Self::Duration | Self::Speed => MPV_FORMAT_DOUBLE,

            Self::TrackList => MPV_FORMAT_NODE,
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
            9 => Some(Self::TrackList),

            _ => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "type", content = "value", rename_all = "camelCase")]
pub enum MpvPropertyValue {
    Flag(bool),
    Double(f64),
    Tracks(MediaTracks),
    Unavailable,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn track_list_uses_node_format() {
        assert_eq!(MpvProperty::TrackList.format(), MPV_FORMAT_NODE,);
    }

    #[test]
    fn track_list_has_correct_name() {
        assert_eq!(MpvProperty::TrackList.name(), "track-list",);
    }

    #[test]
    fn property_ids_are_consistent() {
        for property in MpvProperty::ALL {
            assert_eq!(MpvProperty::from_id(property.id()), Some(property),);
        }
    }

    #[test]
    fn unknown_property_id_returns_none() {
        assert_eq!(MpvProperty::from_id(999), None,);
    }
}

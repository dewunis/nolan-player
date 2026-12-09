use reqwest::Url;

pub enum PlayerCommand {
    Load {
        url: Url,
    },

    Play,

    Pause,

    Stop,

    SetVolume {
        volume: u8,
    },

    SetMute {
        muted: bool,
    },

    SelectAudioTrack {
        track_id: i64,
    },

    SelectSubtitleTrack {
        track_id: Option<i64>,
    },

    SeekAbsolute {
        position: f64,
    },

    SeekRelative {
        offset: f64,
    },

    SetSpeed {
        speed: f64,
    },
}

impl PlayerCommand {
    pub fn name(&self) -> &'static str {
        match self {
            Self::Load { .. } => "load",

            Self::Play => "play",

            Self::Pause => "pause",

            Self::Stop => "stop",

            Self::SetVolume { .. } => "setVolume",

            Self::SetMute { .. } => "setMute",

            Self::SelectAudioTrack { .. } => {
                "selectAudioTrack"
            }

            Self::SelectSubtitleTrack { .. } => {
                "selectSubtitleTrack"
            }

            Self::SeekAbsolute { .. } => {
                "seekAbsolute"
            }

            Self::SeekRelative { .. } => {
                "seekRelative"
            }

            Self::SetSpeed { .. } => {
                "setSpeed"
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn audio_track_command_name() {
        let command = PlayerCommand::SelectAudioTrack {
            track_id: 2,
        };

        assert_eq!(command.name(), "selectAudioTrack");
    }

    #[test]
    fn subtitle_track_command_name() {
        let command = PlayerCommand::SelectSubtitleTrack {
            track_id: Some(1),
        };

        assert_eq!(command.name(), "selectSubtitleTrack");
    }

    #[test]
    fn disable_subtitle_command_name() {
        let command = PlayerCommand::SelectSubtitleTrack {
            track_id: None,
        };

        assert_eq!(command.name(), "selectSubtitleTrack");
    }

    #[test]
    fn absolute_seek_command_name() {
        let command = PlayerCommand::SeekAbsolute {
            position: 120.0,
        };

        assert_eq!(command.name(), "seekAbsolute");
    }

    #[test]
    fn relative_seek_command_name() {
        let command = PlayerCommand::SeekRelative {
            offset: -10.0,
        };

        assert_eq!(command.name(), "seekRelative");
    }

    #[test]
    fn playback_speed_command_name() {
        let command = PlayerCommand::SetSpeed {
            speed: 1.5,
        };

        assert_eq!(command.name(), "setSpeed");
    }
}
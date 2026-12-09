use reqwest::Url;

pub enum PlayerCommand {
    Load { url: Url },

    Play,

    Pause,

    Stop,

    SetVolume { volume: u8 },

    SetMute { muted: bool },

    SelectAudioTrack { track_id: i64 },

    SelectSubtitleTrack { track_id: Option<i64> },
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

            Self::SelectAudioTrack { .. } => "selectAudioTrack",

            Self::SelectSubtitleTrack { .. } => "selectSubtitleTrack",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn audio_track_command_name() {
        let command = PlayerCommand::SelectAudioTrack { track_id: 2 };

        assert_eq!(command.name(), "selectAudioTrack",);
    }

    #[test]
    fn subtitle_track_command_name() {
        let command = PlayerCommand::SelectSubtitleTrack { track_id: Some(1) };

        assert_eq!(command.name(), "selectSubtitleTrack",);
    }

    #[test]
    fn disable_subtitle_command_name() {
        let command = PlayerCommand::SelectSubtitleTrack { track_id: None };

        assert_eq!(command.name(), "selectSubtitleTrack",);
    }
}

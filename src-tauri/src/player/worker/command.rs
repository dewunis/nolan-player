use reqwest::Url;

pub enum PlayerCommand {
    Load { url: Url },

    Play,

    Pause,

    Stop,

    SetVolume { volume: u8 },

    SetMute { muted: bool },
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
        }
    }
}

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PlaybackStatus {
    #[default]
    Idle,

    Loading,

    Ready,

    Playing,

    Paused,

    Buffering,

    Stopped,

    Ended,

    Error,
}

impl PlaybackStatus {
    pub fn is_active(self) -> bool {
        matches!(
            self,
            Self::Loading | Self::Ready | Self::Playing | Self::Paused | Self::Buffering
        )
    }

    pub fn is_terminal(self) -> bool {
        matches!(self, Self::Stopped | Self::Ended | Self::Error)
    }
}

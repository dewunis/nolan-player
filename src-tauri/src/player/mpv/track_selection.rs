use super::{context::MpvContext, error::MpvError};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TrackSelection {
    Audio(i64),
    Subtitle(Option<i64>),
}

impl TrackSelection {
    fn property(self) -> &'static str {
        match self {
            Self::Audio(_) => "aid",
            Self::Subtitle(_) => "sid",
        }
    }

    fn value(self) -> String {
        match self {
            Self::Audio(id) => id.to_string(),

            Self::Subtitle(Some(id)) => id.to_string(),

            Self::Subtitle(None) => "no".to_string(),
        }
    }

    pub fn is_valid(self) -> bool {
        match self {
            Self::Audio(id) => id > 0,

            Self::Subtitle(Some(id)) => id > 0,

            Self::Subtitle(None) => true,
        }
    }
}

impl MpvContext {
    pub fn select_audio_track(&self, track_id: i64) -> Result<(), MpvError> {
        self.apply_track_selection(TrackSelection::Audio(track_id))
    }

    pub fn select_subtitle_track(&self, track_id: Option<i64>) -> Result<(), MpvError> {
        self.apply_track_selection(TrackSelection::Subtitle(track_id))
    }

    fn apply_track_selection(&self, selection: TrackSelection) -> Result<(), MpvError> {
        if !selection.is_valid() {
            return Err(MpvError::Api {
                code: -4,
                message: "Identifiant de piste invalide.".to_string(),
            });
        }

        let value = selection.value();

        self.command(&["set", selection.property(), &value])
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn audio_selection_uses_aid() {
        let selection = TrackSelection::Audio(2);

        assert_eq!(selection.property(), "aid");
        assert_eq!(selection.value(), "2");
        assert!(selection.is_valid());
    }

    #[test]
    fn subtitle_selection_uses_sid() {
        let selection = TrackSelection::Subtitle(Some(3));

        assert_eq!(selection.property(), "sid");
        assert_eq!(selection.value(), "3");
        assert!(selection.is_valid());
    }

    #[test]
    fn disable_subtitles() {
        let selection = TrackSelection::Subtitle(None);

        assert_eq!(selection.property(), "sid");
        assert_eq!(selection.value(), "no");
        assert!(selection.is_valid());
    }

    #[test]
    fn reject_zero_audio_track() {
        assert!(!TrackSelection::Audio(0).is_valid());
    }

    #[test]
    fn reject_negative_audio_track() {
        assert!(!TrackSelection::Audio(-1).is_valid());
    }

    #[test]
    fn reject_zero_subtitle_track() {
        assert!(!TrackSelection::Subtitle(Some(0)).is_valid());
    }

    #[test]
    fn reject_negative_subtitle_track() {
        assert!(!TrackSelection::Subtitle(Some(-1)).is_valid());
    }
}

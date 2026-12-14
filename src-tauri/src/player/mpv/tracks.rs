use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TrackType {
    Audio,
    Subtitle,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaTrack {
    pub id: i64,

    pub track_type: TrackType,

    pub title: Option<String>,

    pub language: Option<String>,

    pub codec: Option<String>,

    pub selected: bool,

    pub is_default: bool,

    pub forced: bool,

    pub external: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaTracks {
    pub audio: Vec<MediaTrack>,

    pub subtitles: Vec<MediaTrack>,
}

impl MediaTracks {
    pub fn from_tracks(tracks: Vec<MediaTrack>) -> Self {
        let mut result = Self::default();

        for track in tracks {
            match track.track_type {
                TrackType::Audio => {
                    result.audio.push(track);
                }

                TrackType::Subtitle => {
                    result.subtitles.push(track);
                }
            }
        }

        result
    }

    #[cfg(test)]
    pub fn selected_audio(&self) -> Option<i64> {
        self.audio
            .iter()
            .find(|track| track.selected)
            .map(|track| track.id)
    }

    #[cfg(test)]
    pub fn selected_subtitle(&self) -> Option<i64> {
        self.subtitles
            .iter()
            .find(|track| track.selected)
            .map(|track| track.id)
    }

    pub fn has_audio(&self, id: i64) -> bool {
        self.audio.iter().any(|track| track.id == id)
    }

    pub fn has_subtitle(&self, id: i64) -> bool {
        self.subtitles.iter().any(|track| track.id == id)
    }

    #[cfg(test)]
    pub fn is_empty(&self) -> bool {
        self.audio.is_empty() && self.subtitles.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn track(id: i64, track_type: TrackType, selected: bool) -> MediaTrack {
        MediaTrack {
            id,
            track_type,
            title: None,
            language: None,
            codec: None,
            selected,
            is_default: false,
            forced: false,
            external: false,
        }
    }

    #[test]
    fn default_tracks_are_empty() {
        let tracks = MediaTracks::default();

        assert!(tracks.is_empty());
        assert_eq!(tracks.selected_audio(), None);
        assert_eq!(tracks.selected_subtitle(), None);
    }

    #[test]
    fn separate_audio_and_subtitle_tracks() {
        let tracks = MediaTracks::from_tracks(vec![
            track(1, TrackType::Audio, true),
            track(2, TrackType::Audio, false),
            track(1, TrackType::Subtitle, false),
        ]);

        assert_eq!(tracks.audio.len(), 2);
        assert_eq!(tracks.subtitles.len(), 1);
    }

    #[test]
    fn detect_selected_audio_track() {
        let tracks = MediaTracks::from_tracks(vec![
            track(1, TrackType::Audio, false),
            track(2, TrackType::Audio, true),
        ]);

        assert_eq!(tracks.selected_audio(), Some(2));
    }

    #[test]
    fn detect_selected_subtitle_track() {
        let tracks = MediaTracks::from_tracks(vec![
            track(1, TrackType::Subtitle, false),
            track(2, TrackType::Subtitle, true),
        ]);

        assert_eq!(tracks.selected_subtitle(), Some(2));
    }

    #[test]
    fn detect_disabled_subtitles() {
        let tracks = MediaTracks::from_tracks(vec![
            track(1, TrackType::Subtitle, false),
            track(2, TrackType::Subtitle, false),
        ]);

        assert_eq!(tracks.selected_subtitle(), None);
    }

    #[test]
    fn validate_audio_track_id() {
        let tracks = MediaTracks::from_tracks(vec![track(1, TrackType::Audio, true)]);

        assert!(tracks.has_audio(1));
        assert!(!tracks.has_audio(99));
    }

    #[test]
    fn validate_subtitle_track_id() {
        let tracks = MediaTracks::from_tracks(vec![track(2, TrackType::Subtitle, true)]);

        assert!(tracks.has_subtitle(2));
        assert!(!tracks.has_subtitle(99));
    }

    #[test]
    fn audio_and_subtitles_can_share_same_id() {
        let tracks = MediaTracks::from_tracks(vec![
            track(1, TrackType::Audio, true),
            track(1, TrackType::Subtitle, true),
        ]);

        assert_eq!(tracks.selected_audio(), Some(1));
        assert_eq!(tracks.selected_subtitle(), Some(1));
    }

    #[test]
    fn serialize_tracks_in_camel_case() {
        let tracks = MediaTracks::from_tracks(vec![track(1, TrackType::Audio, true)]);

        let value = serde_json::to_value(tracks).unwrap();

        assert_eq!(value["audio"][0]["id"], 1);
        assert_eq!(value["audio"][0]["trackType"], "audio");
        assert_eq!(value["audio"][0]["selected"], true);
        assert_eq!(value["audio"][0]["isDefault"], false);
    }
}

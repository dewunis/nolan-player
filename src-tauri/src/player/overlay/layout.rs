use crate::player::{
    models::PlaybackMediaType,
    state::{PlaybackSnapshot, PlaybackStatus},
};

pub fn status_uses_video_area(status: PlaybackStatus) -> bool {
    matches!(
        status,
        PlaybackStatus::Loading
            | PlaybackStatus::Ready
            | PlaybackStatus::Buffering
            | PlaybackStatus::Error
            | PlaybackStatus::Ended
    )
}

// Keep transparent space above the 58px bar for tooltips inside the WebView.
pub const OVERLAY_HEIGHT: f64 = 94.0;

// The controls remain 96px high; the transparent area above holds the preview.
pub const OVERLAY_VOD_HEIGHT: f64 = 132.0;

pub const OVERLAY_MENU_HEIGHT: f64 = 340.0;

pub const OVERLAY_VOD_MENU_HEIGHT: f64 = 400.0;

pub fn has_timeline(snapshot: &PlaybackSnapshot) -> bool {
    let is_on_demand = snapshot
        .media
        .as_ref()
        .map(|media| {
            matches!(
                media.media_type,
                PlaybackMediaType::Movie | PlaybackMediaType::Series
            )
        })
        .unwrap_or(false);

    let has_duration = snapshot
        .duration
        .map(|duration| duration.is_finite() && duration > 0.0)
        .unwrap_or(false);

    is_on_demand && has_duration
}

pub fn overlay_height(snapshot: &PlaybackSnapshot, menu_open: bool) -> f64 {
    resolve_height(has_timeline(snapshot), menu_open)
}

fn resolve_height(has_timeline: bool, menu_open: bool) -> f64 {
    match (has_timeline, menu_open) {
        (false, false) => OVERLAY_HEIGHT,

        (false, true) => OVERLAY_MENU_HEIGHT,

        (true, false) => OVERLAY_VOD_HEIGHT,

        (true, true) => OVERLAY_VOD_MENU_HEIGHT,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loading_and_interrupted_playback_use_the_video_area() {
        for status in [
            PlaybackStatus::Loading,
            PlaybackStatus::Ready,
            PlaybackStatus::Buffering,
            PlaybackStatus::Error,
            PlaybackStatus::Ended,
        ] {
            assert!(status_uses_video_area(status));
        }
        for status in [
            PlaybackStatus::Playing,
            PlaybackStatus::Paused,
            PlaybackStatus::Stopped,
            PlaybackStatus::Idle,
        ] {
            assert!(!status_uses_video_area(status));
        }
    }

    #[test]
    fn live_overlay_height() {
        assert_eq!(resolve_height(false, false), 94.0,);
    }

    #[test]
    fn live_overlay_menu_height() {
        assert_eq!(resolve_height(false, true), 340.0,);
    }

    #[test]
    fn vod_overlay_height() {
        assert_eq!(resolve_height(true, false), 132.0,);
    }

    #[test]
    fn vod_overlay_menu_height() {
        assert_eq!(resolve_height(true, true), 400.0,);
    }

    #[test]
    fn default_snapshot_has_no_timeline() {
        assert!(!has_timeline(&PlaybackSnapshot::default()));
    }
}

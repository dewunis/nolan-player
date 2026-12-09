use std::{
    sync::Mutex,
    time::{Duration, Instant},
};

const HIDE_TIMEOUT: Duration = Duration::from_secs(3);

#[derive(Debug, Clone, Copy)]
pub(super) struct CursorPosition {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug)]
struct VisibilityState {
    last_cursor: Option<(i32, i32)>,
    last_activity: Instant,
    was_inside_video: bool,
    menu_open: bool,
}

impl Default for VisibilityState {
    fn default() -> Self {
        Self {
            last_cursor: None,
            last_activity: Instant::now(),
            was_inside_video: false,
            menu_open: false,
        }
    }
}

#[derive(Default)]
pub struct OverlayVisibility {
    state: Mutex<VisibilityState>,
}

impl OverlayVisibility {
    pub fn new() -> Self {
        Self::default()
    }

    pub(super) fn set_menu_open(&self, open: bool) {
        let mut state = self.state.lock().unwrap_or_else(|error| error.into_inner());

        state.menu_open = open;
        state.last_activity = Instant::now();
    }

    pub(super) fn is_menu_open(&self) -> bool {
        let state = self.state.lock().unwrap_or_else(|error| error.into_inner());

        state.menu_open
    }

    pub(super) fn should_show(
        &self,
        cursor: CursorPosition,
        inside_video: bool,
        inside_controls: bool,
        force_visible: bool,
    ) -> bool {
        self.should_show_at(
            cursor,
            inside_video,
            inside_controls,
            force_visible,
            Instant::now(),
        )
    }

    fn should_show_at(
        &self,
        cursor: CursorPosition,
        inside_video: bool,
        inside_controls: bool,
        force_visible: bool,
        now: Instant,
    ) -> bool {
        let mut state = self.state.lock().unwrap_or_else(|error| error.into_inner());

        let position = (cursor.x, cursor.y);

        let moved = state.last_cursor != Some(position);

        let entered_video = inside_video && !state.was_inside_video;

        state.last_cursor = Some(position);
        state.was_inside_video = inside_video;

        if state.menu_open {
            state.last_activity = now;

            return true;
        }

        if force_visible {
            state.last_activity = now;

            return true;
        }

        if inside_controls {
            state.last_activity = now;

            return true;
        }

        if inside_video && (moved || entered_video) {
            state.last_activity = now;
        }

        if !inside_video {
            return false;
        }

        now.saturating_duration_since(state.last_activity) < HIDE_TIMEOUT
    }

    pub fn reset(&self) {
        let mut state = self.state.lock().unwrap_or_else(|error| error.into_inner());

        *state = VisibilityState::default();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn cursor(x: i32, y: i32) -> CursorPosition {
        CursorPosition { x, y }
    }

    #[test]
    fn show_controls_on_mouse_enter() {
        let visibility = OverlayVisibility::new();
        let now = Instant::now();

        assert!(visibility.should_show_at(cursor(100, 100), true, false, false, now,));
    }

    #[test]
    fn hide_controls_after_inactivity() {
        let visibility = OverlayVisibility::new();
        let now = Instant::now();

        visibility.should_show_at(cursor(100, 100), true, false, false, now);

        assert!(!visibility.should_show_at(
            cursor(100, 100),
            true,
            false,
            false,
            now + Duration::from_secs(4),
        ));
    }

    #[test]
    fn show_controls_after_mouse_movement() {
        let visibility = OverlayVisibility::new();
        let now = Instant::now();

        visibility.should_show_at(cursor(100, 100), true, false, false, now);

        assert!(visibility.should_show_at(
            cursor(110, 100),
            true,
            false,
            false,
            now + Duration::from_secs(5),
        ));
    }

    #[test]
    fn keep_controls_visible_when_hovered() {
        let visibility = OverlayVisibility::new();
        let now = Instant::now();

        visibility.should_show_at(cursor(100, 100), true, true, false, now);

        assert!(visibility.should_show_at(
            cursor(100, 100),
            true,
            true,
            false,
            now + Duration::from_secs(10),
        ));
    }

    #[test]
    fn keep_controls_visible_when_paused() {
        let visibility = OverlayVisibility::new();

        assert!(visibility.should_show_at(cursor(0, 0), false, false, true, Instant::now(),));
    }

    #[test]
    fn hide_controls_when_mouse_leaves_video() {
        let visibility = OverlayVisibility::new();
        let now = Instant::now();

        visibility.should_show_at(cursor(100, 100), true, false, false, now);

        assert!(!visibility.should_show_at(
            cursor(500, 500),
            false,
            false,
            false,
            now + Duration::from_millis(100),
        ));
    }

    #[test]
    fn keep_controls_visible_when_menu_is_open() {
        let visibility = OverlayVisibility::new();

        visibility.set_menu_open(true);

        let now = Instant::now();

        visibility.should_show_at(cursor(100, 100), true, false, false, now);

        assert!(visibility.should_show_at(
            cursor(100, 100),
            true,
            false,
            false,
            now + Duration::from_secs(30),
        ));
    }

    #[test]
    fn keep_menu_visible_when_cursor_leaves_video() {
        let visibility = OverlayVisibility::new();

        visibility.set_menu_open(true);

        assert!(visibility.should_show_at(cursor(500, 500), false, false, false, Instant::now(),));
    }

    #[test]
    fn resume_auto_hide_after_menu_closes() {
        let visibility = OverlayVisibility::new();

        visibility.set_menu_open(true);

        visibility.should_show_at(cursor(100, 100), true, false, false, Instant::now());

        visibility.set_menu_open(false);

        let now = Instant::now();

        assert!(visibility.should_show_at(cursor(100, 100), true, false, false, now,));

        assert!(!visibility.should_show_at(
            cursor(100, 100),
            true,
            false,
            false,
            now + Duration::from_secs(4),
        ));
    }

    #[test]
    fn reset_closes_menu() {
        let visibility = OverlayVisibility::new();

        visibility.set_menu_open(true);

        assert!(visibility.is_menu_open());

        visibility.reset();

        assert!(!visibility.is_menu_open());
    }
}

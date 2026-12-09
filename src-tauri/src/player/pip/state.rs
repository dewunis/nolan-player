use std::sync::{
    Mutex,
    atomic::{AtomicBool, Ordering},
};

#[derive(Debug, Clone, Copy)]
pub struct EmbeddedBounds {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

#[derive(Default)]
pub struct PipState {
    active: AtomicBool,
    embedded_bounds: Mutex<Option<EmbeddedBounds>>,
}

impl PipState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn is_active(&self) -> bool {
        self.active.load(Ordering::Acquire)
    }

    pub(super) fn set_active(&self, active: bool) {
        self.active.store(active, Ordering::Release);
    }

    pub fn remember_bounds(&self, bounds: EmbeddedBounds) -> Result<(), String> {
        let mut current = self
            .embedded_bounds
            .lock()
            .map_err(|_| "Dimensions du lecteur indisponibles.".to_string())?;

        *current = Some(bounds);

        Ok(())
    }

    pub fn embedded_bounds(&self) -> Option<EmbeddedBounds> {
        self.embedded_bounds.lock().ok().and_then(|bounds| *bounds)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pip_is_disabled_by_default() {
        let state = PipState::new();

        assert!(!state.is_active());
    }

    #[test]
    fn change_pip_mode() {
        let state = PipState::new();

        state.set_active(true);
        assert!(state.is_active());

        state.set_active(false);
        assert!(!state.is_active());
    }

    #[test]
    fn remember_embedded_bounds() {
        let state = PipState::new();

        state
            .remember_bounds(EmbeddedBounds {
                x: 500,
                y: 100,
                width: 640,
                height: 360,
            })
            .unwrap();

        let bounds = state.embedded_bounds().unwrap();

        assert_eq!(bounds.x, 500);
        assert_eq!(bounds.width, 640);
        assert_eq!(bounds.height, 360);
    }
}

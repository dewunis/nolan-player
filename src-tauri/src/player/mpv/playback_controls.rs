use super::{context::MpvContext, error::MpvError};

pub const MIN_PLAYBACK_SPEED: f64 = 0.5;
pub const MAX_PLAYBACK_SPEED: f64 = 2.0;
pub const DEFAULT_PLAYBACK_SPEED: f64 = 1.0;

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum SeekMode {
    Absolute,
    Relative,
}

impl SeekMode {
    fn as_mpv_flag(self) -> &'static str {
        match self {
            Self::Absolute => "absolute+exact",
            Self::Relative => "relative+exact",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SeekRequest {
    pub seconds: f64,
    pub mode: SeekMode,
}

impl SeekRequest {
    pub fn absolute(position: f64) -> Self {
        Self {
            seconds: position,
            mode: SeekMode::Absolute,
        }
    }

    pub fn relative(offset: f64) -> Self {
        Self {
            seconds: offset,
            mode: SeekMode::Relative,
        }
    }

    pub fn is_valid(self) -> bool {
        if !self.seconds.is_finite() {
            return false;
        }

        match self.mode {
            SeekMode::Absolute => self.seconds >= 0.0,
            SeekMode::Relative => true,
        }
    }
}

pub fn is_valid_playback_speed(speed: f64) -> bool {
    speed.is_finite() && (MIN_PLAYBACK_SPEED..=MAX_PLAYBACK_SPEED).contains(&speed)
}

impl MpvContext {
    pub fn seek(&self, request: SeekRequest) -> Result<(), MpvError> {
        if !request.is_valid() {
            return Err(MpvError::Api {
                code: -4,
                message: "Position de lecture invalide.".to_string(),
            });
        }

        let seconds = request.seconds.to_string();

        self.command(&["seek", &seconds, request.mode.as_mpv_flag()])
    }

    pub fn seek_absolute(&self, position: f64) -> Result<(), MpvError> {
        self.seek(SeekRequest::absolute(position))
    }

    pub fn seek_relative(&self, offset: f64) -> Result<(), MpvError> {
        self.seek(SeekRequest::relative(offset))
    }

    pub fn set_speed(&self, speed: f64) -> Result<(), MpvError> {
        if !is_valid_playback_speed(speed) {
            return Err(MpvError::Api {
                code: -4,
                message: format!(
                    "La vitesse de lecture doit être comprise entre {} et {}.",
                    MIN_PLAYBACK_SPEED, MAX_PLAYBACK_SPEED,
                ),
            });
        }

        let value = speed.to_string();

        self.command(&["set", "speed", &value])
    }

    pub fn reset_speed(&self) -> Result<(), MpvError> {
        self.set_speed(DEFAULT_PLAYBACK_SPEED)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn absolute_seek_uses_correct_flag() {
        assert_eq!(SeekMode::Absolute.as_mpv_flag(), "absolute+exact",);
    }

    #[test]
    fn relative_seek_uses_correct_flag() {
        assert_eq!(SeekMode::Relative.as_mpv_flag(), "relative+exact",);
    }

    #[test]
    fn accept_absolute_seek() {
        let request = SeekRequest::absolute(120.0);

        assert!(request.is_valid());

        assert_eq!(request.seconds, 120.0);

        assert_eq!(request.mode, SeekMode::Absolute,);
    }

    #[test]
    fn accept_seek_to_beginning() {
        assert!(SeekRequest::absolute(0.0).is_valid());
    }

    #[test]
    fn reject_negative_absolute_seek() {
        assert!(!SeekRequest::absolute(-10.0).is_valid());
    }

    #[test]
    fn accept_forward_relative_seek() {
        assert!(SeekRequest::relative(10.0).is_valid());
    }

    #[test]
    fn accept_backward_relative_seek() {
        assert!(SeekRequest::relative(-10.0).is_valid());
    }

    #[test]
    fn reject_non_finite_absolute_seek() {
        for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(!SeekRequest::absolute(value).is_valid());
        }
    }

    #[test]
    fn reject_non_finite_relative_seek() {
        for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(!SeekRequest::relative(value).is_valid());
        }
    }

    #[test]
    fn accept_supported_playback_speeds() {
        for speed in [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0] {
            assert!(is_valid_playback_speed(speed));
        }
    }

    #[test]
    fn reject_speed_below_minimum() {
        assert!(!is_valid_playback_speed(0.25));
    }

    #[test]
    fn reject_speed_above_maximum() {
        assert!(!is_valid_playback_speed(2.5));
    }

    #[test]
    fn reject_zero_speed() {
        assert!(!is_valid_playback_speed(0.0));
    }

    #[test]
    fn reject_negative_speed() {
        assert!(!is_valid_playback_speed(-1.0));
    }

    #[test]
    fn reject_non_finite_speed() {
        for speed in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(!is_valid_playback_speed(speed));
        }
    }

    #[test]
    fn default_speed_is_valid() {
        assert_eq!(DEFAULT_PLAYBACK_SPEED, 1.0);

        assert!(is_valid_playback_speed(DEFAULT_PLAYBACK_SPEED));
    }
}

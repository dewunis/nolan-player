use std::time::{Duration, Instant};

use reqwest::Url;

use crate::player::mpv::{MpvEndReason, MpvEvent};

// One recovery policy per worker/session. Never open another stream while the
// current demuxer is alive, and never retry an initial authentication/load error.
#[derive(Default)]
pub(super) struct LiveRecovery {
    url: Option<Url>,
    started: Option<Instant>,
    has_played: bool,
    attempts: u32,
    due: Option<Instant>,
}

impl LiveRecovery {
    pub fn load(&mut self, url: &Url, is_live: bool) {
        *self = Self::default();
        if is_live && matches!(url.scheme(), "http" | "https") {
            self.url = Some(url.clone());
        }
    }

    pub fn cancel(&mut self) {
        *self = Self::default();
    }

    pub fn observe(&mut self, event: &MpvEvent, now: Instant) -> bool {
        match event {
            MpvEvent::PlaybackRestart => {
                self.has_played = true;
                self.started.get_or_insert(now);
            }
            MpvEvent::EndFile {
                reason, error_code, ..
            } => {
                if matches!(reason, MpvEndReason::Stop | MpvEndReason::Quit) {
                    self.cancel();
                    return false;
                }
                if self
                    .started
                    .take()
                    .is_some_and(|start| now.duration_since(start) >= Duration::from_secs(30))
                {
                    self.attempts = 0;
                }
                // -13 is a generic load failure. Only retry it after this
                // session actually played; initial 401/403/404 never loop.
                let recoverable = *reason == MpvEndReason::Eof
                    || (*reason == MpvEndReason::Error && *error_code == Some(-13));
                if self.url.is_some() && self.has_played && recoverable && self.attempts < 3 {
                    self.due = Some(now + Duration::from_secs(2_u64 << self.attempts));
                    self.attempts += 1;
                    return true;
                }
                self.due = None;
            }
            _ => {}
        }
        false
    }

    pub fn take_due(&mut self, now: Instant) -> Option<Url> {
        if self.due.is_some_and(|due| now >= due) {
            self.due = None;
            return self.url.clone();
        }
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ended(reason: MpvEndReason) -> MpvEvent {
        MpvEvent::EndFile {
            reason,
            error_code: Some(-13),
            error_message: None,
            playlist_entry_id: 1,
        }
    }

    #[test]
    fn recovery_is_bounded_delayed_and_cancelled() {
        let mut recovery = LiveRecovery::default();
        let url = Url::parse("http://127.0.0.1/live").unwrap();
        let mut now = Instant::now();
        recovery.load(&url, true);
        assert!(!recovery.observe(&ended(MpvEndReason::Error), now));
        recovery.observe(&MpvEvent::PlaybackRestart, now);
        for delay in [2, 4, 8] {
            assert!(recovery.observe(&ended(MpvEndReason::Error), now));
            assert!(recovery.take_due(now).is_none());
            now += Duration::from_secs(delay);
            assert_eq!(recovery.take_due(now), Some(url.clone()));
        }
        assert!(!recovery.observe(&ended(MpvEndReason::Error), now));
        recovery.load(&url, true);
        recovery.observe(&MpvEvent::PlaybackRestart, now);
        assert!(recovery.observe(&ended(MpvEndReason::Eof), now));
        recovery.cancel();
        assert!(recovery.take_due(now + Duration::from_secs(60)).is_none());
        recovery.load(&url, false);
        recovery.observe(&MpvEvent::PlaybackRestart, now);
        assert!(!recovery.observe(&ended(MpvEndReason::Eof), now));
    }

    #[test]
    fn replacement_and_voluntary_stop_discard_retry() {
        let now = Instant::now();
        let url = Url::parse("http://127.0.0.1/live").unwrap();
        for stop in [true, false] {
            let mut recovery = LiveRecovery::default();
            recovery.load(&url, true);
            recovery.observe(&MpvEvent::PlaybackRestart, now);
            assert!(recovery.observe(&ended(MpvEndReason::Eof), now));
            if stop {
                recovery.observe(&ended(MpvEndReason::Stop), now);
            } else {
                recovery.load(&Url::parse("http://127.0.0.1/other").unwrap(), true);
            }
            assert!(recovery.take_due(now + Duration::from_secs(60)).is_none());
        }
    }
}

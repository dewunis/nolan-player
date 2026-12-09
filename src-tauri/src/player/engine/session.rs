#[derive(Debug, Default)]
pub(super) struct PlaybackSession {
    latest_request: u64,
    active_session: u64,
}

impl PlaybackSession {
    pub fn next_request(&mut self) -> u64 {
        self.latest_request = self.latest_request.wrapping_add(1);

        self.latest_request
    }

    pub fn is_latest_request(&self, request_id: u64) -> bool {
        self.latest_request == request_id
    }

    pub fn next_session(&mut self) -> u64 {
        self.active_session = self.active_session.wrapping_add(1);

        self.active_session
    }

    pub fn is_active_session(&self, session_id: u64) -> bool {
        self.active_session == session_id
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn latest_request_replaces_previous_request() {
        let mut session = PlaybackSession::default();

        let first = session.next_request();
        let second = session.next_request();

        assert!(!session.is_latest_request(first));
        assert!(session.is_latest_request(second));
    }

    #[test]
    fn new_session_invalidates_previous_session() {
        let mut session = PlaybackSession::default();

        let first = session.next_session();
        let second = session.next_session();

        assert!(!session.is_active_session(first));
        assert!(session.is_active_session(second));
    }

    #[test]
    fn requests_do_not_invalidate_active_session() {
        let mut session = PlaybackSession::default();

        let active = session.next_session();

        session.next_request();
        session.next_request();

        assert!(session.is_active_session(active));
    }
}

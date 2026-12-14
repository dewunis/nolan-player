use std::{
    ffi::CString,
    os::raw::{c_char, c_int},
    path::Path,
    ptr::{NonNull, null},
    time::Duration,
};

use super::{
    bindings::*,
    client_message::decode_interaction,
    error::MpvError,
    events::{MpvEndReason, MpvEvent},
    library::MpvLibrary,
    properties::{MpvProperty, MpvPropertyValue},
    track_decoder::decode_tracks,
};

pub struct MpvContext {
    handle: NonNull<MpvHandle>,
    library: MpvLibrary,
}

impl MpvContext {
    const LIVE_CACHE_SECONDS: &'static str = "6";
    const VOD_CACHE_SECONDS: &'static str = "20";
    const MAX_CACHE_BYTES: &'static str = "33554432";
    const MAX_BACK_CACHE_BYTES: &'static str = "8388608";
    const NETWORK_TIMEOUT_SECONDS: &'static str = "10";

    #[cfg(test)]
    pub fn new(library_path: &Path) -> Result<Self, MpvError> {
        Self::with_window(library_path, None)
    }

    pub fn with_window(
        library_path: &Path,
        window_handle: Option<usize>,
    ) -> Result<Self, MpvError> {
        let library = MpvLibrary::load(library_path)?;

        let handle = unsafe { (library.create)() };

        let handle = NonNull::new(handle).ok_or(MpvError::ContextCreation)?;

        let context = Self { handle, library };

        context.set_option("config", "no")?;
        context.set_option("terminal", "no")?;
        context.set_option("idle", "yes")?;
        context.set_option("hwdec", "auto-safe")?;
        context.set_option("ytdl", "no")?;
        context.set_option("osd-duration", "2000")?;
        context.set_option("osd-level", "0")?;

        if let Some(window_handle) = window_handle {
            let window_id = (window_handle as u32).to_string();

            context.set_option("wid", &window_id)?;
            context.set_option("vo", "gpu")?;
            context.set_option("osc", "no")?;

            context.set_option("input-default-bindings", "no")?;

            context.set_option("input-vo-keyboard", "yes")?;

            context.set_option("input-cursor", "yes")?;

            context.set_option("cursor-autohide", "no")?;

            context.set_option("volume-max", "100")?;
        }

        context.initialize()?;

        if window_handle.is_some() {
            let input_config = include_str!("../../../resources/mpv/input.conf");

            context.command(&["define-section", "nolan-player", input_config, "force"])?;

            context.command(&["enable-section", "nolan-player"])?;
        }

        Ok(context)
    }

    fn initialize(&self) -> Result<(), MpvError> {
        let result = unsafe { (self.library.initialize)(self.handle.as_ptr()) };

        self.library.check_error(result)
    }

    fn set_option(&self, name: &str, value: &str) -> Result<(), MpvError> {
        let name = CString::new(name).map_err(|_| MpvError::InvalidString)?;

        let value = CString::new(value).map_err(|_| MpvError::InvalidString)?;

        let result = unsafe {
            (self.library.set_option_string)(self.handle.as_ptr(), name.as_ptr(), value.as_ptr())
        };

        self.library.check_error(result)
    }

    pub fn command(&self, args: &[&str]) -> Result<(), MpvError> {
        let arguments: Vec<CString> = args
            .iter()
            .map(|argument| CString::new(*argument).map_err(|_| MpvError::InvalidString))
            .collect::<Result<Vec<_>, _>>()?;

        let mut pointers: Vec<*const c_char> =
            arguments.iter().map(|argument| argument.as_ptr()).collect();

        pointers.push(null());

        let result = unsafe { (self.library.command)(self.handle.as_ptr(), pointers.as_ptr()) };

        self.library.check_error(result)
    }

    pub fn load_file(&self, url: &str) -> Result<(), MpvError> {
        self.command(&["loadfile", url, "replace"])
    }

    pub fn configure_stream(&self, is_live: bool) -> Result<(), MpvError> {
        let cache_seconds = if is_live {
            Self::LIVE_CACHE_SECONDS
        } else {
            Self::VOD_CACHE_SECONDS
        };

        for (name, value) in [
            ("cache", "yes"),
            ("cache-secs", cache_seconds),
            ("demuxer-max-bytes", Self::MAX_CACHE_BYTES),
            ("demuxer-max-back-bytes", Self::MAX_BACK_CACHE_BYTES),
            ("network-timeout", Self::NETWORK_TIMEOUT_SECONDS),
            ("curl-max-retries", "3"),
            ("curl-connect-timeout", "10"),
            ("demuxer-readahead-secs", cache_seconds),
            ("cache-pause-wait", "1"),
            ("cache-pause-initial", "no"),
            // Keep native protocol recovery defaults: http-reconnect is not
            // an option supported by the bundled libmpv.
            ("cache-pause", "yes"),
        ] {
            self.command(&["set", name, value])
                .map_err(|error| match error {
                    MpvError::Api { code, message } => MpvError::Api {
                        code,
                        message: format!("Option {name}: {message}"),
                    },
                    error => error,
                })?;
        }

        Ok(())
    }

    pub fn stop(&self) -> Result<(), MpvError> {
        self.command(&["stop"])
    }

    pub fn api_version(&self) -> (u32, u32) {
        self.library.api_version()
    }

    pub fn observe_property(&self, property: MpvProperty) -> Result<(), MpvError> {
        let name = CString::new(property.name()).map_err(|_| MpvError::InvalidString)?;

        let result = unsafe {
            (self.library.observe_property)(
                self.handle.as_ptr(),
                property.id(),
                name.as_ptr(),
                property.format(),
            )
        };

        self.library.check_error(result)
    }

    pub fn observe_default_properties(&self) -> Result<(), MpvError> {
        for property in MpvProperty::ALL {
            self.observe_property(property)?;
        }

        Ok(())
    }

    pub fn wait_event(&mut self, timeout: Duration) -> MpvEvent {
        let event =
            unsafe { (self.library.wait_event)(self.handle.as_ptr(), timeout.as_secs_f64()) };

        if event.is_null() {
            return MpvEvent::None;
        }

        let event = unsafe { &*event };

        match event.event_id {
            MPV_EVENT_NONE => MpvEvent::None,

            MPV_EVENT_SHUTDOWN => MpvEvent::Shutdown,

            MPV_EVENT_START_FILE => MpvEvent::StartFile,

            MPV_EVENT_FILE_LOADED => MpvEvent::FileLoaded,

            MPV_EVENT_PLAYBACK_RESTART => MpvEvent::PlaybackRestart,

            MPV_EVENT_END_FILE => self.parse_end_file(event),

            MPV_EVENT_PROPERTY_CHANGE => self.parse_property_change(event),

            MPV_EVENT_VIDEO_RECONFIG => MpvEvent::VideoReconfig,

            MPV_EVENT_AUDIO_RECONFIG => MpvEvent::AudioReconfig,

            MPV_EVENT_SEEK => MpvEvent::Seek,

            MPV_EVENT_QUEUE_OVERFLOW => MpvEvent::QueueOverflow,

            MPV_EVENT_CLIENT_MESSAGE => match unsafe { decode_interaction(event.data) } {
                Some(action) => MpvEvent::Interaction { action },

                None => MpvEvent::Unknown {
                    event_id: MPV_EVENT_CLIENT_MESSAGE,
                },
            },

            event_id => MpvEvent::Unknown { event_id },
        }
    }

    fn parse_end_file(&self, event: &super::bindings::MpvEvent) -> MpvEvent {
        if event.data.is_null() {
            return MpvEvent::Unknown {
                event_id: MPV_EVENT_END_FILE,
            };
        }

        let data = unsafe { &*(event.data as *const MpvEventEndFile) };

        let reason = match data.reason {
            MPV_END_FILE_REASON_EOF => MpvEndReason::Eof,

            MPV_END_FILE_REASON_STOP => MpvEndReason::Stop,

            MPV_END_FILE_REASON_QUIT => MpvEndReason::Quit,

            MPV_END_FILE_REASON_ERROR => MpvEndReason::Error,

            MPV_END_FILE_REASON_REDIRECT => MpvEndReason::Redirect,

            value => MpvEndReason::Unknown(value),
        };

        let error_code = if reason == MpvEndReason::Error && data.error < 0 {
            Some(data.error)
        } else {
            None
        };

        let error_message = error_code.map(|code| self.library.error_message(code));

        MpvEvent::EndFile {
            reason,
            error_code,
            error_message,
            playlist_entry_id: data.playlist_entry_id,
        }
    }

    fn parse_property_change(&self, event: &super::bindings::MpvEvent) -> MpvEvent {
        let Some(property) = MpvProperty::from_id(event.reply_userdata) else {
            return MpvEvent::Unknown {
                event_id: MPV_EVENT_PROPERTY_CHANGE,
            };
        };

        if event.data.is_null() {
            return MpvEvent::PropertyChange {
                property,
                value: MpvPropertyValue::Unavailable,
            };
        }

        let data = unsafe { &*(event.data as *const MpvEventProperty) };

        let value = if data.data.is_null()
            || data.format == MPV_FORMAT_NONE
            || data.format != property.format()
        {
            MpvPropertyValue::Unavailable
        } else {
            match data.format {
                MPV_FORMAT_FLAG => {
                    let value = unsafe { *(data.data as *const c_int) };

                    MpvPropertyValue::Flag(value != 0)
                }

                MPV_FORMAT_DOUBLE => {
                    let value = unsafe { *(data.data as *const f64) };

                    if value.is_finite() {
                        MpvPropertyValue::Double(value)
                    } else {
                        MpvPropertyValue::Unavailable
                    }
                }

                MPV_FORMAT_NODE => match property {
                    MpvProperty::TrackList => match unsafe { decode_tracks(data.data) } {
                        Some(tracks) => MpvPropertyValue::Tracks(tracks),

                        None => MpvPropertyValue::Unavailable,
                    },

                    _ => MpvPropertyValue::Unavailable,
                },

                _ => MpvPropertyValue::Unavailable,
            }
        };

        MpvEvent::PropertyChange { property, value }
    }
}

impl Drop for MpvContext {
    fn drop(&mut self) {
        unsafe {
            (self.library.terminate_destroy)(self.handle.as_ptr());
        }
    }
}

#[cfg(all(test, target_os = "windows", target_arch = "x86_64"))]
mod tests {
    use super::*;

    use std::{path::PathBuf, time::Instant};

    fn library_path() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("vendor")
            .join("libmpv")
            .join("windows")
            .join("x86_64")
            .join("libmpv-2.dll")
    }

    #[test]
    #[ignore = "Requires the bundled native libmpv DLL"]
    fn configure_both_stream_profiles() {
        let context = MpvContext::new(&library_path()).unwrap();
        context.configure_stream(true).expect("Live stream options");
        context.configure_stream(false).expect("VOD stream options");
        context
            .command(&["osd-msg-bar", "set", "volume", "42"])
            .unwrap();
        context
            .command(&["osd-msg-bar", "set", "mute", "yes"])
            .unwrap();
        context.command(&["no-osd", "set", "mute", "no"]).unwrap();
    }

    #[test]
    #[ignore = "Requires the bundled native libmpv DLL"]
    fn configured_profiles_start_local_playback() {
        for is_live in [true, false] {
            let mut context = MpvContext::new(&library_path()).unwrap();
            context.command(&["set", "vo", "null"]).unwrap();
            context.command(&["set", "ao", "null"]).unwrap();
            context.reset_speed().unwrap();
            context.configure_stream(is_live).unwrap();
            context.command(&["set", "pause", "no"]).unwrap();
            // FFmpeg generates frames locally: no IPTV connection or fixture.
            context
                .load_file("av://lavfi:testsrc=size=32x32:rate=10:duration=1")
                .unwrap();
            let deadline = Instant::now() + Duration::from_secs(10);
            let mut loaded = false;
            let mut started = false;
            while Instant::now() < deadline {
                match context.wait_event(Duration::from_millis(50)) {
                    MpvEvent::FileLoaded => loaded = true,
                    MpvEvent::PlaybackRestart => {
                        started = true;
                        break;
                    }
                    MpvEvent::EndFile {
                        reason: MpvEndReason::Error,
                        error_message,
                        ..
                    } => {
                        panic!("Local playback failed: {error_message:?}");
                    }
                    _ => {}
                }
            }
            context.stop().unwrap();
            assert!(loaded && started, "Playback did not start (live={is_live})");
        }
    }

    #[test]
    #[ignore = "Requires the native libmpv DLL"]
    fn initialize_mpv() {
        let context = MpvContext::new(&library_path()).unwrap();

        let (major, minor) = context.api_version();

        println!("MPV API version: {major}.{minor}");

        assert_eq!(major, 2);
    }

    #[test]
    #[ignore = "Requires the native libmpv DLL"]
    fn receive_native_interaction() {
        use crate::player::mpv::interactions::PlayerInteraction;

        let mut context = MpvContext::new(&library_path()).unwrap();

        context
            .command(&["script-message", "nolan-player", "toggle-fullscreen"])
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(5);

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(100));

            if let MpvEvent::Interaction { action } = event {
                assert_eq!(action, PlayerInteraction::ToggleFullscreen,);

                return;
            }
        }

        panic!("Native interaction was not received");
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn play_video_and_receive_events() {
        let mut context = MpvContext::new(&library_path()).unwrap();

        context.observe_default_properties().unwrap();

        context
            .load_file("https://www.w3schools.com/html/mov_bbb.mp4")
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(60);

        let mut loaded = false;
        let mut started = false;
        let mut ended = false;

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(100));

            match event {
                MpvEvent::FileLoaded => {
                    loaded = true;
                }

                MpvEvent::PlaybackRestart => {
                    started = true;
                }

                MpvEvent::EndFile { reason, .. } => {
                    assert_eq!(reason, MpvEndReason::Eof,);

                    ended = true;

                    break;
                }

                _ => {}
            }
        }

        assert!(loaded);
        assert!(started);
        assert!(ended);
    }

    #[test]
    #[ignore = "Requires the native libmpv DLL"]
    fn receive_playback_error() {
        let mut context = MpvContext::new(&library_path()).unwrap();

        let missing_file = std::env::temp_dir().join("nolan-player-nonexistent-video.mp4");

        context.load_file(&missing_file.to_string_lossy()).unwrap();

        let deadline = Instant::now() + Duration::from_secs(15);

        let mut received_error = false;

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(100));

            if let MpvEvent::EndFile {
                reason, error_code, ..
            } = event
            {
                if reason == MpvEndReason::Error {
                    assert!(error_code.is_some());

                    received_error = true;

                    break;
                }
            }
        }

        assert!(received_error);
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn observe_native_track_list() {
        let mut context = MpvContext::new(&library_path()).unwrap();

        context.observe_property(MpvProperty::TrackList).unwrap();

        context
            .load_file("https://www.w3schools.com/html/mov_bbb.mp4")
            .unwrap();

        let deadline = Instant::now() + Duration::from_secs(30);

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(100));

            match event {
                MpvEvent::PropertyChange {
                    property: MpvProperty::TrackList,
                    value: MpvPropertyValue::Tracks(tracks),
                } => {
                    if !tracks.audio.is_empty() {
                        println!(
                            "Detected tracks:\n{}",
                            serde_json::to_string_pretty(&tracks).unwrap(),
                        );

                        context.stop().unwrap();

                        return;
                    }
                }

                MpvEvent::EndFile {
                    reason: MpvEndReason::Error,
                    error_message,
                    ..
                } => {
                    panic!("Playback failed: {:?}", error_message,);
                }

                _ => {}
            }
        }

        panic!("No audio tracks were detected");
    }
}

use std::{
    ffi::{CString, c_int},
    path::Path,
    ptr::NonNull,
    time::Duration,
};

use super::{
    bindings::{self, MpvHandle},
    error::MpvError,
    events::{MpvEndReason, MpvEvent},
    library::MpvLibrary,
    properties::{MpvProperty, MpvPropertyValue},
};

pub struct MpvContext {
    handle: NonNull<MpvHandle>,
    library: MpvLibrary,
}

impl MpvContext {
    pub fn new(library_path: &Path) -> Result<Self, MpvError> {
        let library = MpvLibrary::load(library_path)?;

        let handle = unsafe { (library.create)() };

        let handle = NonNull::new(handle).ok_or(MpvError::ContextCreation)?;

        let context = Self { handle, library };

        context.set_option("config", "no")?;
        context.set_option("terminal", "no")?;
        context.set_option("idle", "yes")?;
        context.set_option("hwdec", "auto-safe")?;
        context.set_option("ytdl", "no")?;

        context.initialize()?;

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
        if args.is_empty() {
            return Err(MpvError::InvalidString);
        }

        let strings = args
            .iter()
            .map(|value| CString::new(*value).map_err(|_| MpvError::InvalidString))
            .collect::<Result<Vec<_>, _>>()?;

        let mut pointers = strings
            .iter()
            .map(|value| value.as_ptr())
            .collect::<Vec<_>>();

        pointers.push(std::ptr::null());

        let result = unsafe { (self.library.command)(self.handle.as_ptr(), pointers.as_ptr()) };

        self.library.check_error(result)
    }

    pub fn load_file(&self, url: &str) -> Result<(), MpvError> {
        self.command(&["loadfile", url, "replace"])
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

    pub fn unobserve_property(&self, property: MpvProperty) -> Result<(), MpvError> {
        let result =
            unsafe { (self.library.unobserve_property)(self.handle.as_ptr(), property.id()) };

        self.library.check_error(result)
    }

    pub fn wait_event(&mut self, timeout: Duration) -> MpvEvent {
        let pointer =
            unsafe { (self.library.wait_event)(self.handle.as_ptr(), timeout.as_secs_f64()) };

        if pointer.is_null() {
            return MpvEvent::None;
        }

        let event = unsafe { &*pointer };

        match event.event_id {
            bindings::MPV_EVENT_NONE => MpvEvent::None,

            bindings::MPV_EVENT_SHUTDOWN => MpvEvent::Shutdown,

            bindings::MPV_EVENT_START_FILE => MpvEvent::StartFile,

            bindings::MPV_EVENT_FILE_LOADED => MpvEvent::FileLoaded,

            bindings::MPV_EVENT_PLAYBACK_RESTART => MpvEvent::PlaybackRestart,

            bindings::MPV_EVENT_END_FILE => self.parse_end_file(event),

            bindings::MPV_EVENT_PROPERTY_CHANGE => self.parse_property_change(event),

            bindings::MPV_EVENT_VIDEO_RECONFIG => MpvEvent::VideoReconfig,

            bindings::MPV_EVENT_AUDIO_RECONFIG => MpvEvent::AudioReconfig,

            bindings::MPV_EVENT_SEEK => MpvEvent::Seek,

            bindings::MPV_EVENT_QUEUE_OVERFLOW => MpvEvent::QueueOverflow,

            event_id => MpvEvent::Unknown { event_id },
        }
    }

    fn parse_property_change(&self, event: &bindings::MpvEvent) -> MpvEvent {
        let Some(property) = MpvProperty::from_id(event.reply_userdata) else {
            return MpvEvent::Unknown {
                event_id: event.event_id,
            };
        };

        if event.data.is_null() {
            return MpvEvent::PropertyChange {
                property,
                value: MpvPropertyValue::Unavailable,
            };
        }

        let data = unsafe { &*event.data.cast::<bindings::MpvEventProperty>() };

        let value = if data.format == bindings::MPV_FORMAT_NONE
            || data.data.is_null()
            || data.format != property.format()
        {
            MpvPropertyValue::Unavailable
        } else {
            match data.format {
                bindings::MPV_FORMAT_FLAG => {
                    let value = unsafe { *data.data.cast::<c_int>() };

                    MpvPropertyValue::Flag(value != 0)
                }

                bindings::MPV_FORMAT_DOUBLE => {
                    let value = unsafe { *data.data.cast::<f64>() };

                    if value.is_finite() {
                        MpvPropertyValue::Double(value)
                    } else {
                        MpvPropertyValue::Unavailable
                    }
                }

                _ => MpvPropertyValue::Unavailable,
            }
        };

        MpvEvent::PropertyChange { property, value }
    }

    fn parse_end_file(&self, event: &bindings::MpvEvent) -> MpvEvent {
        if event.data.is_null() {
            return MpvEvent::Unknown {
                event_id: event.event_id,
            };
        }

        let data = unsafe { &*event.data.cast::<bindings::MpvEventEndFile>() };

        let reason = match data.reason {
            bindings::MPV_END_FILE_REASON_EOF => MpvEndReason::Eof,

            bindings::MPV_END_FILE_REASON_STOP => MpvEndReason::Stop,

            bindings::MPV_END_FILE_REASON_QUIT => MpvEndReason::Quit,

            bindings::MPV_END_FILE_REASON_ERROR => MpvEndReason::Error,

            bindings::MPV_END_FILE_REASON_REDIRECT => MpvEndReason::Redirect,

            reason => MpvEndReason::Unknown(reason),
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

    pub fn wakeup(&self) {
        unsafe {
            (self.library.wakeup)(self.handle.as_ptr());
        }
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
    #[ignore = "Requires the native libmpv DLL"]
    fn initialize_mpv() {
        let context = MpvContext::new(&library_path()).expect("Failed to initialize MPV");

        let (major, minor) = context.api_version();

        println!("[MPV] Client API version: {major}.{minor}");

        assert_eq!(major, 2);

        println!("[MPV] Context initialized successfully.");
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn play_video_and_receive_events() {
        let mut context = MpvContext::new(&library_path()).expect("Failed to initialize MPV");

        let url = "https://www.w3schools.com/html/mov_bbb.mp4";

        context
            .load_file(url)
            .expect("Failed to send loadfile command");

        let deadline = Instant::now() + Duration::from_secs(60);

        let mut started = false;
        let mut loaded = false;
        let mut playback_started = false;
        let mut ended = false;

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(250));

            if event == MpvEvent::None {
                continue;
            }

            println!("[MPV Event] {event:?}");

            match event {
                MpvEvent::StartFile => {
                    started = true;
                }

                MpvEvent::FileLoaded => {
                    loaded = true;
                }

                MpvEvent::PlaybackRestart => {
                    playback_started = true;
                }

                MpvEvent::EndFile {
                    reason,
                    error_message,
                    ..
                } => match reason {
                    MpvEndReason::Eof => {
                        ended = true;
                        break;
                    }

                    MpvEndReason::Error => {
                        panic!("Playback failed: {error_message:?}");
                    }

                    MpvEndReason::Redirect => {
                        continue;
                    }

                    _ => {
                        panic!("Unexpected end reason: {reason:?}");
                    }
                },

                MpvEvent::Shutdown => {
                    panic!("MPV unexpectedly stopped");
                }

                MpvEvent::QueueOverflow => {
                    panic!("MPV event queue overflow");
                }

                _ => {}
            }
        }

        assert!(started, "START_FILE not received");

        assert!(loaded, "FILE_LOADED not received");

        assert!(playback_started, "PLAYBACK_RESTART not received");

        assert!(ended, "Video did not finish");

        println!("[MPV] Playback completed successfully.");
    }

    #[test]
    #[ignore = "Requires the native libmpv DLL"]
    fn receive_playback_error() {
        let mut context = MpvContext::new(&library_path()).expect("Failed to initialize MPV");

        let missing_file =
            std::env::temp_dir().join(format!("nolan-missing-{}.mp4", std::process::id()));

        assert!(!missing_file.exists());

        context
            .load_file(missing_file.to_str().unwrap())
            .expect("Failed to send loadfile command");

        let deadline = Instant::now() + Duration::from_secs(15);

        let mut error_received = false;

        while Instant::now() < deadline {
            let event = context.wait_event(Duration::from_millis(250));

            if let MpvEvent::EndFile {
                reason,
                error_code,
                error_message,
                ..
            } = event
            {
                println!("[MPV] Reason: {reason:?}");
                println!("[MPV] Error: {error_message:?}");

                assert_eq!(reason, MpvEndReason::Error);

                assert!(error_code.is_some());

                error_received = true;
                break;
            }
        }

        assert!(error_received, "Playback error not received");
    }
}

use std::{ffi::CString, path::Path, ptr::NonNull};

use super::{bindings::MpvHandle, error::MpvError, library::MpvLibrary};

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

        // Disable unnecessary scripts.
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

        // MPV requires a null-terminated argument array.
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
    use std::path::PathBuf;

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
        let path = library_path();

        println!("[MPV] Loading library: {}", path.display());

        let context = MpvContext::new(&path).expect("Failed to initialize MPV");

        let (major, minor) = context.api_version();

        println!("[MPV] Client API version: {major}.{minor}");

        assert_eq!(major, 2);

        println!("[MPV] Context initialized successfully.");

        drop(context);

        println!("[MPV] Context destroyed successfully.");
    }
}

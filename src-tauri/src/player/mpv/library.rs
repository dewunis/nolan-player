use std::{ffi::CStr, path::Path};

use libloading::Library;

use super::{bindings::*, error::MpvError};

pub struct MpvLibrary {
    pub(super) create: MpvCreate,
    pub(super) initialize: MpvInitialize,
    pub(super) terminate_destroy: MpvTerminateDestroy,
    pub(super) set_option_string: MpvSetOptionString,
    pub(super) command: MpvCommand,

    pub(super) wait_event: MpvWaitEvent,
    pub(super) wakeup: MpvWakeup,

    pub(super) observe_property: MpvObserveProperty,
    pub(super) unobserve_property: MpvUnobserveProperty,

    error_string: MpvErrorString,
    client_api_version: MpvClientApiVersion,

    _library: Library,
}

impl MpvLibrary {
    pub fn load(path: &Path) -> Result<Self, MpvError> {
        if !path.is_file() {
            return Err(MpvError::LibraryNotFound);
        }

        let library = unsafe { Library::new(path) }
            .map_err(|error| MpvError::LibraryLoad(error.to_string()))?;

        unsafe {
            let create = Self::load_symbol::<MpvCreate>(&library, b"mpv_create\0")?;

            let initialize = Self::load_symbol::<MpvInitialize>(&library, b"mpv_initialize\0")?;

            let terminate_destroy =
                Self::load_symbol::<MpvTerminateDestroy>(&library, b"mpv_terminate_destroy\0")?;

            let set_option_string =
                Self::load_symbol::<MpvSetOptionString>(&library, b"mpv_set_option_string\0")?;

            let command = Self::load_symbol::<MpvCommand>(&library, b"mpv_command\0")?;

            let wait_event = Self::load_symbol::<MpvWaitEvent>(&library, b"mpv_wait_event\0")?;

            let wakeup = Self::load_symbol::<MpvWakeup>(&library, b"mpv_wakeup\0")?;

            let observe_property =
                Self::load_symbol::<MpvObserveProperty>(&library, b"mpv_observe_property\0")?;

            let unobserve_property =
                Self::load_symbol::<MpvUnobserveProperty>(&library, b"mpv_unobserve_property\0")?;

            let error_string =
                Self::load_symbol::<MpvErrorString>(&library, b"mpv_error_string\0")?;

            let client_api_version =
                Self::load_symbol::<MpvClientApiVersion>(&library, b"mpv_client_api_version\0")?;

            let version = client_api_version();
            let major = (version >> 16) as u32;

            if major != 2 {
                return Err(MpvError::IncompatibleApi(major));
            }

            Ok(Self {
                create,
                initialize,
                terminate_destroy,
                set_option_string,
                command,
                wait_event,
                wakeup,
                observe_property,
                unobserve_property,
                error_string,
                client_api_version,
                _library: library,
            })
        }
    }

    unsafe fn load_symbol<T: Copy>(library: &Library, name: &[u8]) -> Result<T, MpvError> {
        let symbol = unsafe { library.get::<T>(name) }
            .map_err(|error| MpvError::SymbolLoad(error.to_string()))?;

        Ok(*symbol)
    }

    pub fn api_version(&self) -> (u32, u32) {
        let version = unsafe { (self.client_api_version)() };

        ((version >> 16) as u32, (version & 0xffff) as u32)
    }

    pub(super) fn error_message(&self, code: i32) -> String {
        unsafe {
            let pointer = (self.error_string)(code);

            if pointer.is_null() {
                return "Erreur MPV inconnue".to_string();
            }

            CStr::from_ptr(pointer).to_string_lossy().into_owned()
        }
    }

    pub(super) fn check_error(&self, code: i32) -> Result<(), MpvError> {
        if code >= 0 {
            return Ok(());
        }

        Err(MpvError::Api {
            code,
            message: self.error_message(code),
        })
    }
}

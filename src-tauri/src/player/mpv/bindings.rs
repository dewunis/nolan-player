use std::ffi::{c_char, c_double, c_int, c_ulong, c_void};

#[repr(C)]
pub struct MpvHandle {
    _private: [u8; 0],
}

// Event identifiers

pub const MPV_EVENT_NONE: c_int = 0;
pub const MPV_EVENT_SHUTDOWN: c_int = 1;
pub const MPV_EVENT_START_FILE: c_int = 6;
pub const MPV_EVENT_END_FILE: c_int = 7;
pub const MPV_EVENT_FILE_LOADED: c_int = 8;
pub const MPV_EVENT_CLIENT_MESSAGE: c_int = 16;
pub const MPV_EVENT_VIDEO_RECONFIG: c_int = 17;
pub const MPV_EVENT_AUDIO_RECONFIG: c_int = 18;
pub const MPV_EVENT_SEEK: c_int = 20;
pub const MPV_EVENT_PLAYBACK_RESTART: c_int = 21;
pub const MPV_EVENT_PROPERTY_CHANGE: c_int = 22;
pub const MPV_EVENT_QUEUE_OVERFLOW: c_int = 24;

// End file reasons

pub const MPV_END_FILE_REASON_EOF: c_int = 0;
pub const MPV_END_FILE_REASON_STOP: c_int = 2;
pub const MPV_END_FILE_REASON_QUIT: c_int = 3;
pub const MPV_END_FILE_REASON_ERROR: c_int = 4;
pub const MPV_END_FILE_REASON_REDIRECT: c_int = 5;

// Property formats

pub const MPV_FORMAT_NONE: c_int = 0;
pub const MPV_FORMAT_STRING: c_int = 1;
pub const MPV_FORMAT_OSD_STRING: c_int = 2;
pub const MPV_FORMAT_FLAG: c_int = 3;
pub const MPV_FORMAT_INT64: c_int = 4;
pub const MPV_FORMAT_DOUBLE: c_int = 5;
pub const MPV_FORMAT_NODE: c_int = 6;
pub const MPV_FORMAT_NODE_ARRAY: c_int = 7;
pub const MPV_FORMAT_NODE_MAP: c_int = 8;
pub const MPV_FORMAT_BYTE_ARRAY: c_int = 9;

// Node structures

#[repr(C)]
pub union MpvNodeValue {
    pub string: *mut c_char,
    pub flag: c_int,
    pub int64: i64,
    pub double: c_double,
    pub list: *mut MpvNodeList,
    pub byte_array: *mut MpvByteArray,
}

#[repr(C)]
pub struct MpvNode {
    pub value: MpvNodeValue,
    pub format: c_int,
}

#[repr(C)]
pub struct MpvNodeList {
    pub num: c_int,
    pub values: *mut MpvNode,
    pub keys: *mut *mut c_char,
}

#[repr(C)]
pub struct MpvByteArray {
    pub data: *mut c_void,
    pub size: usize,
}

// Event structures

#[repr(C)]
pub struct MpvEvent {
    pub event_id: c_int,
    pub error: c_int,
    pub reply_userdata: u64,
    pub data: *mut c_void,
}

#[repr(C)]
pub struct MpvEventEndFile {
    pub reason: c_int,
    pub error: c_int,
    pub playlist_entry_id: i64,
    pub playlist_insert_id: i64,
    pub playlist_insert_num_entries: c_int,
}

#[repr(C)]
pub struct MpvEventProperty {
    pub name: *const c_char,
    pub format: c_int,
    pub data: *mut c_void,
}

#[repr(C)]
pub struct MpvEventClientMessage {
    pub num_args: c_int,
    pub args: *const *const c_char,
}

// Context functions

pub type MpvCreate = unsafe extern "C" fn() -> *mut MpvHandle;

pub type MpvInitialize = unsafe extern "C" fn(ctx: *mut MpvHandle) -> c_int;

pub type MpvTerminateDestroy = unsafe extern "C" fn(ctx: *mut MpvHandle);

pub type MpvSetOptionString =
    unsafe extern "C" fn(ctx: *mut MpvHandle, name: *const c_char, value: *const c_char) -> c_int;

pub type MpvCommand =
    unsafe extern "C" fn(ctx: *mut MpvHandle, args: *const *const c_char) -> c_int;

pub type MpvErrorString = unsafe extern "C" fn(error: c_int) -> *const c_char;

pub type MpvClientApiVersion = unsafe extern "C" fn() -> c_ulong;

// Event functions

pub type MpvWaitEvent =
    unsafe extern "C" fn(ctx: *mut MpvHandle, timeout: c_double) -> *mut MpvEvent;

pub type MpvWakeup = unsafe extern "C" fn(ctx: *mut MpvHandle);

// Property observation functions

pub type MpvObserveProperty = unsafe extern "C" fn(
    ctx: *mut MpvHandle,
    reply_userdata: u64,
    name: *const c_char,
    format: c_int,
) -> c_int;

pub type MpvUnobserveProperty =
    unsafe extern "C" fn(ctx: *mut MpvHandle, reply_userdata: u64) -> c_int;

#[cfg(test)]
mod tests {
    use super::*;
    use std::mem::{align_of, size_of};

    #[cfg(target_pointer_width = "64")]
    #[test]
    fn node_value_has_expected_layout() {
        assert_eq!(size_of::<MpvNodeValue>(), 8);
        assert_eq!(align_of::<MpvNodeValue>(), 8);
    }

    #[cfg(target_pointer_width = "64")]
    #[test]
    fn node_has_expected_layout() {
        assert_eq!(size_of::<MpvNode>(), 16);
        assert_eq!(align_of::<MpvNode>(), 8);
    }

    #[cfg(target_pointer_width = "64")]
    #[test]
    fn node_list_has_expected_layout() {
        assert_eq!(size_of::<MpvNodeList>(), 24);
        assert_eq!(align_of::<MpvNodeList>(), 8);
    }
}

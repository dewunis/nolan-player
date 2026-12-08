use std::ffi::{c_char, c_int, c_ulong};

#[repr(C)]
pub struct MpvHandle {
    _private: [u8; 0],
}

pub type MpvCreate = unsafe extern "C" fn() -> *mut MpvHandle;

pub type MpvInitialize = unsafe extern "C" fn(ctx: *mut MpvHandle) -> c_int;

pub type MpvTerminateDestroy = unsafe extern "C" fn(ctx: *mut MpvHandle);

pub type MpvSetOptionString =
    unsafe extern "C" fn(ctx: *mut MpvHandle, name: *const c_char, value: *const c_char) -> c_int;

pub type MpvCommand =
    unsafe extern "C" fn(ctx: *mut MpvHandle, args: *const *const c_char) -> c_int;

pub type MpvErrorString = unsafe extern "C" fn(error: c_int) -> *const c_char;

pub type MpvClientApiVersion = unsafe extern "C" fn() -> c_ulong;

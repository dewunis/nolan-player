use std::{
    ffi::{CStr, c_void},
    slice,
};

use super::{bindings::MpvEventClientMessage, interactions::PlayerInteraction};

const MAX_ARGUMENTS: usize = 16;

/// Decodes a client message received from libmpv.
///
/// # Safety
///
/// `data` must point to a valid mpv_event_client_message
/// returned by mpv_wait_event. It must remain valid for
/// the duration of this call.
pub unsafe fn decode_interaction(data: *const c_void) -> Option<PlayerInteraction> {
    if data.is_null() {
        return None;
    }

    let message = unsafe { &*data.cast::<MpvEventClientMessage>() };

    if message.num_args <= 0 || message.args.is_null() {
        return None;
    }

    let count = message.num_args as usize;

    if count > MAX_ARGUMENTS {
        return None;
    }

    let pointers = unsafe { slice::from_raw_parts(message.args, count) };

    let mut args = Vec::with_capacity(count);

    for &pointer in pointers {
        if pointer.is_null() {
            return None;
        }

        let value = unsafe { CStr::from_ptr(pointer) };

        args.push(value.to_str().ok()?.to_owned());
    }

    PlayerInteraction::from_args(&args)
}

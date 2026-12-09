use std::{
    ffi::{CStr, c_void},
    slice,
};

use super::{
    bindings::{
        MPV_FORMAT_FLAG, MPV_FORMAT_INT64, MPV_FORMAT_NODE_ARRAY, MPV_FORMAT_NODE_MAP,
        MPV_FORMAT_STRING, MpvNode,
    },
    tracks::{MediaTrack, MediaTracks, TrackType},
};

const MAX_TRACKS: usize = 1024;
const MAX_TRACK_FIELDS: usize = 256;

/// Decode an MPV track-list property.
///
/// # Safety
///
/// `data` must point to a valid MpvNode received
/// from libmpv. All nested pointers must remain valid
/// for the duration of this call.
pub unsafe fn decode_tracks(data: *const c_void) -> Option<MediaTracks> {
    if data.is_null() {
        return None;
    }

    let node = unsafe { &*data.cast::<MpvNode>() };

    if node.format != MPV_FORMAT_NODE_ARRAY {
        return None;
    }

    let list = unsafe { node.value.list.as_ref() }?;

    if list.num < 0 {
        return None;
    }

    let count = list.num as usize;

    if count > MAX_TRACKS {
        return None;
    }

    if count == 0 {
        return Some(MediaTracks::default());
    }

    if list.values.is_null() {
        return None;
    }

    let values = unsafe { slice::from_raw_parts(list.values, count) };

    let mut tracks = Vec::with_capacity(count);

    for node in values {
        if let Some(track) = unsafe { decode_track(node) } {
            tracks.push(track);
        }
    }

    Some(MediaTracks::from_tracks(tracks))
}

/// Decode a single track map.
///
/// # Safety
///
/// The node and its nested pointers must be valid
/// for the duration of this call.
unsafe fn decode_track(node: &MpvNode) -> Option<MediaTrack> {
    if node.format != MPV_FORMAT_NODE_MAP {
        return None;
    }

    let list = unsafe { node.value.list.as_ref() }?;

    if list.num <= 0 {
        return None;
    }

    let count = list.num as usize;

    if count > MAX_TRACK_FIELDS {
        return None;
    }

    if list.values.is_null() || list.keys.is_null() {
        return None;
    }

    let keys = unsafe { slice::from_raw_parts(list.keys, count) };

    let values = unsafe { slice::from_raw_parts(list.values, count) };

    let mut id = None;
    let mut track_type = None;

    let mut title = None;
    let mut language = None;
    let mut codec = None;

    let mut selected = false;
    let mut is_default = false;
    let mut forced = false;
    let mut external = false;

    for (&key, value) in keys.iter().zip(values.iter()) {
        if key.is_null() {
            continue;
        }

        let key = unsafe { CStr::from_ptr(key) };

        match key.to_bytes() {
            b"id" => {
                id = unsafe { read_int64(value) };
            }

            b"type" => {
                track_type = match unsafe { read_string(value) }.as_deref() {
                    Some("audio") => Some(TrackType::Audio),

                    Some("sub") => Some(TrackType::Subtitle),

                    _ => None,
                };
            }

            b"title" => {
                title = unsafe { read_string(value) };
            }

            b"lang" => {
                language = unsafe { read_string(value) };
            }

            b"codec" => {
                codec = unsafe { read_string(value) };
            }

            b"selected" => {
                selected = unsafe { read_flag(value) }.unwrap_or(false);
            }

            b"default" => {
                is_default = unsafe { read_flag(value) }.unwrap_or(false);
            }

            b"forced" => {
                forced = unsafe { read_flag(value) }.unwrap_or(false);
            }

            b"external" => {
                external = unsafe { read_flag(value) }.unwrap_or(false);
            }

            _ => {}
        }
    }

    let id = id?;
    let track_type = track_type?;

    if id <= 0 {
        return None;
    }

    Some(MediaTrack {
        id,
        track_type,
        title,
        language,
        codec,
        selected,
        is_default,
        forced,
        external,
    })
}

/// Read a string from an MPV node.
///
/// # Safety
///
/// If the node contains a string, its pointer must
/// reference a valid null-terminated C string.
unsafe fn read_string(node: &MpvNode) -> Option<String> {
    if node.format != MPV_FORMAT_STRING {
        return None;
    }

    let pointer = unsafe { node.value.string };

    if pointer.is_null() {
        return None;
    }

    let value = unsafe { CStr::from_ptr(pointer) }.to_string_lossy();

    let value = value.trim();

    if value.is_empty() {
        return None;
    }

    Some(value.to_owned())
}

/// Read an integer from an MPV node.
unsafe fn read_int64(node: &MpvNode) -> Option<i64> {
    if node.format != MPV_FORMAT_INT64 {
        return None;
    }

    Some(unsafe { node.value.int64 })
}

/// Read a boolean from an MPV node.
unsafe fn read_flag(node: &MpvNode) -> Option<bool> {
    if node.format != MPV_FORMAT_FLAG {
        return None;
    }

    Some(unsafe { node.value.flag != 0 })
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::{ffi::CString, ptr};

    use crate::player::mpv::bindings::{MPV_FORMAT_NONE, MpvNodeList, MpvNodeValue};

    fn string_node(value: &CString) -> MpvNode {
        MpvNode {
            value: MpvNodeValue {
                string: value.as_ptr().cast_mut(),
            },
            format: MPV_FORMAT_STRING,
        }
    }

    fn int_node(value: i64) -> MpvNode {
        MpvNode {
            value: MpvNodeValue { int64: value },
            format: MPV_FORMAT_INT64,
        }
    }

    fn flag_node(value: bool) -> MpvNode {
        MpvNode {
            value: MpvNodeValue {
                flag: i32::from(value),
            },
            format: MPV_FORMAT_FLAG,
        }
    }

    #[test]
    fn reject_null_data() {
        let result = unsafe { decode_tracks(ptr::null()) };

        assert!(result.is_none());
    }

    #[test]
    fn reject_invalid_root_format() {
        let node = MpvNode {
            value: MpvNodeValue { int64: 0 },
            format: MPV_FORMAT_NONE,
        };

        let result = unsafe { decode_tracks((&node as *const MpvNode).cast()) };

        assert!(result.is_none());
    }

    #[test]
    fn decode_empty_track_list() {
        let mut list = MpvNodeList {
            num: 0,
            values: ptr::null_mut(),
            keys: ptr::null_mut(),
        };

        let node = MpvNode {
            value: MpvNodeValue { list: &mut list },
            format: MPV_FORMAT_NODE_ARRAY,
        };

        let tracks = unsafe { decode_tracks((&node as *const MpvNode).cast()) }.unwrap();

        assert!(tracks.is_empty());
    }

    #[test]
    fn reject_invalid_track_count() {
        let mut list = MpvNodeList {
            num: -1,
            values: ptr::null_mut(),
            keys: ptr::null_mut(),
        };

        let node = MpvNode {
            value: MpvNodeValue { list: &mut list },
            format: MPV_FORMAT_NODE_ARRAY,
        };

        let result = unsafe { decode_tracks((&node as *const MpvNode).cast()) };

        assert!(result.is_none());
    }

    #[test]
    fn reject_excessive_track_count() {
        let mut list = MpvNodeList {
            num: (MAX_TRACKS + 1) as i32,
            values: ptr::null_mut(),
            keys: ptr::null_mut(),
        };

        let node = MpvNode {
            value: MpvNodeValue { list: &mut list },
            format: MPV_FORMAT_NODE_ARRAY,
        };

        let result = unsafe { decode_tracks((&node as *const MpvNode).cast()) };

        assert!(result.is_none());
    }

    #[test]
    fn decode_audio_track() {
        let track_type = CString::new("audio").unwrap();

        let language = CString::new("fra").unwrap();

        let title = CString::new("French").unwrap();

        let codec = CString::new("aac").unwrap();

        let field_names: Vec<CString> = [
            "id", "type", "lang", "title", "codec", "selected", "default", "forced", "external",
        ]
        .iter()
        .map(|name| CString::new(*name).unwrap())
        .collect();

        let mut keys: Vec<_> = field_names
            .iter()
            .map(|name| name.as_ptr().cast_mut())
            .collect();

        let mut values = vec![
            int_node(1),
            string_node(&track_type),
            string_node(&language),
            string_node(&title),
            string_node(&codec),
            flag_node(true),
            flag_node(true),
            flag_node(false),
            flag_node(false),
        ];

        let mut map = MpvNodeList {
            num: values.len() as i32,
            values: values.as_mut_ptr(),
            keys: keys.as_mut_ptr(),
        };

        let track_node = MpvNode {
            value: MpvNodeValue { list: &mut map },
            format: MPV_FORMAT_NODE_MAP,
        };

        let mut nodes = vec![track_node];

        let mut root_list = MpvNodeList {
            num: nodes.len() as i32,
            values: nodes.as_mut_ptr(),
            keys: ptr::null_mut(),
        };

        let root = MpvNode {
            value: MpvNodeValue {
                list: &mut root_list,
            },
            format: MPV_FORMAT_NODE_ARRAY,
        };

        let tracks = unsafe { decode_tracks((&root as *const MpvNode).cast()) }.unwrap();

        assert_eq!(tracks.audio.len(), 1);
        assert!(tracks.subtitles.is_empty());

        let track = &tracks.audio[0];

        assert_eq!(track.id, 1);
        assert_eq!(track.track_type, TrackType::Audio);
        assert_eq!(track.language.as_deref(), Some("fra"));
        assert_eq!(track.title.as_deref(), Some("French"));
        assert_eq!(track.codec.as_deref(), Some("aac"));

        assert!(track.selected);
        assert!(track.is_default);
        assert!(!track.forced);
        assert!(!track.external);
    }

    #[test]
    fn decode_subtitle_track() {
        let track_type = CString::new("sub").unwrap();

        let language = CString::new("eng").unwrap();

        let field_names: Vec<CString> = ["id", "type", "lang", "selected", "forced"]
            .iter()
            .map(|name| CString::new(*name).unwrap())
            .collect();

        let mut keys: Vec<_> = field_names
            .iter()
            .map(|name| name.as_ptr().cast_mut())
            .collect();

        let mut values = vec![
            int_node(2),
            string_node(&track_type),
            string_node(&language),
            flag_node(false),
            flag_node(true),
        ];

        let mut map = MpvNodeList {
            num: values.len() as i32,
            values: values.as_mut_ptr(),
            keys: keys.as_mut_ptr(),
        };

        let node = MpvNode {
            value: MpvNodeValue { list: &mut map },
            format: MPV_FORMAT_NODE_MAP,
        };

        let track = unsafe { decode_track(&node) }.unwrap();

        assert_eq!(track.id, 2);

        assert_eq!(track.track_type, TrackType::Subtitle,);

        assert_eq!(track.language.as_deref(), Some("eng"),);

        assert!(!track.selected);
        assert!(track.forced);
        assert!(track.title.is_none());
    }

    #[test]
    fn ignore_video_tracks() {
        let track_type = CString::new("video").unwrap();

        let field_names: Vec<CString> = ["id", "type"]
            .iter()
            .map(|name| CString::new(*name).unwrap())
            .collect();

        let mut keys: Vec<_> = field_names
            .iter()
            .map(|name| name.as_ptr().cast_mut())
            .collect();

        let mut values = vec![int_node(1), string_node(&track_type)];

        let mut map = MpvNodeList {
            num: values.len() as i32,
            values: values.as_mut_ptr(),
            keys: keys.as_mut_ptr(),
        };

        let node = MpvNode {
            value: MpvNodeValue { list: &mut map },
            format: MPV_FORMAT_NODE_MAP,
        };

        assert!(unsafe { decode_track(&node) }.is_none());
    }
}

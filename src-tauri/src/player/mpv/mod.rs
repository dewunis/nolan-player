mod bindings;
mod client_message;
mod context;
mod error;
mod events;
pub mod interactions;
mod library;
mod playback_controls;
mod properties;
mod track_decoder;
mod track_selection;
pub mod tracks;

pub use context::MpvContext;

pub use error::MpvError;

pub use events::{MpvEndReason, MpvEvent};

pub use properties::{MpvProperty, MpvPropertyValue};

pub use tracks::MediaTracks;

#[cfg(test)]
pub use tracks::{MediaTrack, TrackType};

pub use playback_controls::{MAX_PLAYBACK_SPEED, MIN_PLAYBACK_SPEED, is_valid_playback_speed};

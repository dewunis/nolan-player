mod bounds;

#[cfg(target_os = "windows")]
pub mod commands;

#[cfg(target_os = "windows")]
mod windows;

#[cfg(target_os = "windows")]
pub use windows::NativeVideoSurface;

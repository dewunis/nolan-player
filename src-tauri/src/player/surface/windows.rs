use std::{
    ptr::{null, null_mut},
    sync::Mutex,
};

use windows_sys::Win32::{
    Foundation::HWND,
    UI::WindowsAndMessaging::{
        CreateWindowExW, HWND_TOP, IsWindow, SW_HIDE, SWP_NOACTIVATE, SWP_SHOWWINDOW, SetWindowPos,
        ShowWindow, WS_CHILD, WS_CLIPCHILDREN, WS_CLIPSIBLINGS,
    },
};

use super::bounds::PhysicalBounds;

const SS_BLACKRECT: u32 = 0x00000004;

#[derive(Default)]
pub struct NativeVideoSurface {
    handle: Mutex<Option<usize>>,
}

impl NativeVideoSurface {
    pub fn new() -> Self {
        Self::default()
    }

    fn is_valid_window(hwnd: usize) -> bool {
        hwnd != 0 && (unsafe { IsWindow(hwnd as HWND) }) != 0
    }

    pub(super) fn ensure_created(&self, parent: usize) -> Result<usize, String> {
        let mut handle = self
            .handle
            .lock()
            .map_err(|_| "Surface vidéo indisponible.".to_string())?;

        if let Some(existing) = *handle {
            if Self::is_valid_window(existing) {
                return Ok(existing);
            }

            *handle = None;
        }

        if !Self::is_valid_window(parent) {
            return Err("Fenêtre parente invalide.".to_string());
        }

        let class_name: Vec<u16> = "STATIC".encode_utf16().chain(Some(0)).collect();

        let hwnd = unsafe {
            CreateWindowExW(
                0,
                class_name.as_ptr(),
                null(),
                WS_CHILD | WS_CLIPCHILDREN | WS_CLIPSIBLINGS | SS_BLACKRECT,
                0,
                0,
                1,
                1,
                parent as HWND,
                null_mut(),
                null_mut(),
                null(),
            )
        };

        if hwnd.is_null() {
            return Err(format!(
                "Impossible de créer la surface vidéo : {}",
                std::io::Error::last_os_error()
            ));
        }

        let hwnd = hwnd as usize;

        *handle = Some(hwnd);

        println!("[Surface] Native video surface created.");

        Ok(hwnd)
    }

    pub(super) fn update_bounds(
        &self,
        parent: usize,
        bounds: PhysicalBounds,
    ) -> Result<(), String> {
        let hwnd = self.ensure_created(parent)?;

        let result = unsafe {
            SetWindowPos(
                hwnd as HWND,
                HWND_TOP,
                bounds.x,
                bounds.y,
                bounds.width,
                bounds.height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            )
        };

        if result == 0 {
            return Err(format!(
                "Impossible de positionner la surface : {}",
                std::io::Error::last_os_error()
            ));
        }

        Ok(())
    }

    pub fn hide(&self) -> Result<(), String> {
        let handle = self
            .handle
            .lock()
            .map_err(|_| "Surface vidéo indisponible.".to_string())?;

        if let Some(hwnd) = *handle {
            if Self::is_valid_window(hwnd) {
                unsafe {
                    ShowWindow(hwnd as HWND, SW_HIDE);
                }
            }
        }

        Ok(())
    }

    pub fn handle(&self) -> Option<usize> {
        let handle = self.handle.lock().ok()?;

        handle
            .as_ref()
            .copied()
            .filter(|hwnd| Self::is_valid_window(*hwnd))
    }
}

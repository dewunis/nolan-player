use std::{
    ptr::{null, null_mut},
    sync::Mutex,
};

use windows_sys::Win32::{
    Foundation::{GetLastError, HWND, SetLastError},
    Graphics::Gdi::{CreateRoundRectRgn, DeleteObject, SetWindowRgn},
    UI::WindowsAndMessaging::{
        CreateWindowExW, GetParent, HWND_TOP, IsWindow, SW_HIDE, SWP_NOACTIVATE, SWP_SHOWWINDOW,
        SetParent, SetWindowPos, ShowWindow, WS_CHILD, WS_CLIPCHILDREN, WS_CLIPSIBLINGS,
    },
};

use super::bounds::PhysicalBounds;

const SS_BLACKRECT: u32 = 0x00000004;
const CORNER_RADIUS: i32 = 10;

#[derive(Default)]
pub struct NativeVideoSurface {
    handle: Mutex<Option<usize>>,
    region_size: Mutex<Option<(usize, i32, i32)>>,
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
            return Err("Fenêtre parente invalide.".into());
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

        if let Ok(mut region_size) = self.region_size.lock() {
            *region_size = None;
        }

        println!("[Surface] Native video surface created.");

        Ok(hwnd)
    }

    fn apply_rounded_corners(&self, hwnd: usize, width: i32, height: i32) -> Result<(), String> {
        let mut region_size = self
            .region_size
            .lock()
            .map_err(|_| "Région vidéo indisponible.".to_string())?;

        let size = (hwnd, width, height);

        if *region_size == Some(size) {
            return Ok(());
        }

        let diameter = (CORNER_RADIUS * 2).min(width).min(height).max(1);

        let region = unsafe { CreateRoundRectRgn(0, 0, width, height, diameter, diameter) };

        if region.is_null() {
            return Err("Impossible de créer la région vidéo.".into());
        }

        let result = unsafe { SetWindowRgn(hwnd as HWND, region, 1) };

        if result == 0 {
            unsafe {
                DeleteObject(region);
            }

            return Err("Impossible d'arrondir la surface vidéo.".into());
        }

        *region_size = Some(size);

        Ok(())
    }

    fn position(&self, hwnd: usize, x: i32, y: i32, width: i32, height: i32) -> Result<(), String> {
        if width <= 0 || height <= 0 {
            return Err("Dimensions vidéo invalides.".into());
        }

        let result = unsafe {
            SetWindowPos(
                hwnd as HWND,
                HWND_TOP,
                x,
                y,
                width,
                height,
                SWP_NOACTIVATE | SWP_SHOWWINDOW,
            )
        };

        if result == 0 {
            return Err(format!(
                "Impossible de positionner la surface : {}",
                std::io::Error::last_os_error()
            ));
        }

        self.apply_rounded_corners(hwnd, width, height)?;

        Ok(())
    }

    pub(super) fn update_bounds(
        &self,
        parent: usize,
        bounds: PhysicalBounds,
    ) -> Result<(), String> {
        let hwnd = self.ensure_created(parent)?;

        self.position(hwnd, bounds.x, bounds.y, bounds.width, bounds.height)
    }

    pub fn attach_to(
        &self,
        parent: usize,
        x: i32,
        y: i32,
        width: i32,
        height: i32,
    ) -> Result<(), String> {
        if !Self::is_valid_window(parent) {
            return Err("Fenêtre de destination invalide.".into());
        }

        let hwnd = self
            .handle()
            .ok_or_else(|| "Surface vidéo introuvable.".to_string())?;

        let current_parent = unsafe { GetParent(hwnd as HWND) };

        if current_parent != parent as HWND {
            unsafe {
                SetLastError(0);

                let previous_parent = SetParent(hwnd as HWND, parent as HWND);

                if previous_parent.is_null() {
                    let error = GetLastError();

                    if error != 0 {
                        return Err(format!(
                            "Impossible de transférer la vidéo : erreur Win32 {error}"
                        ));
                    }
                }
            }

            println!("[Surface] Native video surface transferred.");
        }

        self.position(hwnd, x, y, width, height)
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

    pub fn clear_rounded_corners(&self) -> Result<(), String> {
        let hwnd = self
            .handle()
            .ok_or_else(|| "Surface vidéo introuvable.".to_string())?;

        let mut region_size = self
            .region_size
            .lock()
            .map_err(|_| "Région vidéo indisponible.".to_string())?;

        let result = unsafe { SetWindowRgn(hwnd as HWND, null_mut(), 1) };

        if result == 0 {
            return Err("Impossible de supprimer les coins arrondis.".into());
        }

        *region_size = None;

        Ok(())
    }
}

use tauri::{Manager, WebviewWindow};

use tokio::sync::oneshot;

use windows_sys::Win32::{
    Foundation::{HWND, RECT},
    UI::WindowsAndMessaging::{
        GetWindowRect, HWND_TOP, IsIconic, IsWindowVisible, SW_HIDE, SWP_NOACTIVATE,
        SWP_SHOWWINDOW, SetWindowPos, ShowWindow,
    },
};

use crate::player::{pip::state::PipState, surface::NativeVideoSurface};

use super::OVERLAY_LABEL;

const OVERLAY_HEIGHT: f64 = 58.0;
const OVERLAY_MARGIN: f64 = 12.0;

#[tauri::command]
pub async fn player_overlay_sync(window: WebviewWindow, enabled: bool) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Fenêtre non autorisée.".into());
    }

    let (tx, rx) = oneshot::channel();

    let target = window.clone();

    window
        .run_on_main_thread(move || {
            let result = synchronize(&target, enabled);

            let _ = tx.send(result);
        })
        .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de synchroniser les contrôles.".to_string())?
}

fn synchronize(window: &WebviewWindow, enabled: bool) -> Result<(), String> {
    let overlay = window
        .get_webview_window(OVERLAY_LABEL)
        .ok_or_else(|| "Fenêtre overlay introuvable.".to_string())?;

    let overlay_hwnd = overlay.hwnd().map_err(|error| error.to_string())?.0 as HWND;

    let main_hwnd = window.hwnd().map_err(|error| error.to_string())?.0 as HWND;

    let pip = window.state::<PipState>();

    if pip.is_active()
        || !enabled
        || (unsafe { IsIconic(main_hwnd) }) != 0
        || (unsafe { IsWindowVisible(main_hwnd) }) == 0
    {
        hide(overlay_hwnd);

        return Ok(());
    }

    let surface = window.state::<NativeVideoSurface>();

    let Some(surface_handle) = surface.handle() else {
        hide(overlay_hwnd);

        return Ok(());
    };

    let surface_hwnd = surface_handle as HWND;

    if (unsafe { IsWindowVisible(surface_hwnd) }) == 0 {
        hide(overlay_hwnd);

        return Ok(());
    }

    let video_rect = get_rect(surface_hwnd)?;

    let scale = window.scale_factor().map_err(|error| error.to_string())?;

    let margin = (OVERLAY_MARGIN * scale).round() as i32;

    let video_width = video_rect.right - video_rect.left;

    let video_height = video_rect.bottom - video_rect.top;

    let height = (OVERLAY_HEIGHT * scale).round() as i32;

    let height = height.min(video_height - margin * 2);

    let width = video_width - margin * 2;

    if width <= 0 || height <= 0 {
        hide(overlay_hwnd);

        return Ok(());
    }

    let x = video_rect.left + margin;
    let y = video_rect.bottom - height - margin;

    let current_rect = get_rect(overlay_hwnd)?;

    let already_positioned = current_rect.left == x
        && current_rect.top == y
        && current_rect.right - current_rect.left == width
        && current_rect.bottom - current_rect.top == height;

    let visible = (unsafe { IsWindowVisible(overlay_hwnd) }) != 0;

    if already_positioned && visible {
        return Ok(());
    }

    let result = unsafe {
        SetWindowPos(
            overlay_hwnd,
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
            "Impossible de positionner l'overlay : {}",
            std::io::Error::last_os_error()
        ));
    }

    Ok(())
}

fn get_rect(hwnd: HWND) -> Result<RECT, String> {
    let mut rect = RECT {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
    };

    let result = unsafe { GetWindowRect(hwnd, &mut rect) };

    if result == 0 {
        return Err(format!(
            "Impossible de récupérer les dimensions : {}",
            std::io::Error::last_os_error()
        ));
    }

    Ok(rect)
}

fn hide(hwnd: HWND) {
    if (unsafe { IsWindowVisible(hwnd) }) != 0 {
        unsafe {
            ShowWindow(hwnd, SW_HIDE);
        }
    }
}

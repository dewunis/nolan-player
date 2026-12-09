use tauri::{Manager, WebviewWindow};

use tokio::sync::oneshot;

use windows_sys::Win32::{
    Foundation::{HWND, POINT, RECT},
    UI::WindowsAndMessaging::{
        GetCursorPos, GetForegroundWindow, GetWindowRect, HWND_TOP, IsIconic, IsWindowVisible,
        SW_HIDE, SWP_NOACTIVATE, SWP_SHOWWINDOW, SetWindowPos, ShowWindow,
    },
};

use crate::player::{
    engine::PlaybackEngine, pip::state::PipState, state::PlaybackStatus,
    surface::NativeVideoSurface,
};

use super::{
    OVERLAY_LABEL,
    visibility::{CursorPosition, OverlayVisibility},
};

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

    let visibility = window.state::<OverlayVisibility>();

    if pip.is_active()
        || !enabled
        || (unsafe { IsIconic(main_hwnd) }) != 0
        || (unsafe { IsWindowVisible(main_hwnd) }) == 0
    {
        hide(overlay_hwnd);

        visibility.reset();

        return Ok(());
    }

    // Do not display controls over another application.
    let foreground = unsafe { GetForegroundWindow() };

    if foreground != main_hwnd && foreground != overlay_hwnd {
        hide(overlay_hwnd);

        visibility.reset();

        return Ok(());
    }

    let surface = window.state::<NativeVideoSurface>();

    let Some(surface_handle) = surface.handle() else {
        hide(overlay_hwnd);

        visibility.reset();

        return Ok(());
    };

    let surface_hwnd = surface_handle as HWND;

    if (unsafe { IsWindowVisible(surface_hwnd) }) == 0 {
        hide(overlay_hwnd);

        visibility.reset();

        return Ok(());
    }

    let video_rect = get_rect(surface_hwnd)?;

    let overlay_rect = get_rect(overlay_hwnd)?;

    let cursor = get_cursor_position()?;

    let overlay_visible = (unsafe { IsWindowVisible(overlay_hwnd) }) != 0;

    let inside_video = contains_point(&video_rect, cursor);

    let inside_controls = overlay_visible && contains_point(&overlay_rect, cursor);

    let engine = window.state::<PlaybackEngine>();

    let snapshot = engine.snapshot();

    let force_visible = matches!(
        snapshot.status,
        PlaybackStatus::Idle
            | PlaybackStatus::Loading
            | PlaybackStatus::Ready
            | PlaybackStatus::Paused
            | PlaybackStatus::Buffering
            | PlaybackStatus::Stopped
            | PlaybackStatus::Ended
            | PlaybackStatus::Error
    );

    let should_show = visibility.should_show(cursor, inside_video, inside_controls, force_visible);

    if !should_show {
        hide(overlay_hwnd);

        return Ok(());
    }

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

    let already_positioned = overlay_rect.left == x
        && overlay_rect.top == y
        && overlay_rect.right - overlay_rect.left == width
        && overlay_rect.bottom - overlay_rect.top == height;

    if already_positioned && overlay_visible {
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

fn get_cursor_position() -> Result<CursorPosition, String> {
    let mut point = POINT { x: 0, y: 0 };

    let result = unsafe { GetCursorPos(&mut point) };

    if result == 0 {
        return Err("Impossible de récupérer la position de la souris.".into());
    }

    Ok(CursorPosition {
        x: point.x,
        y: point.y,
    })
}

fn contains_point(rect: &RECT, point: CursorPosition) -> bool {
    point.x >= rect.left && point.x < rect.right && point.y >= rect.top && point.y < rect.bottom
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

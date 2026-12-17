use tauri::{Emitter, Manager, WebviewWindow};

use tokio::sync::oneshot;

use windows_sys::Win32::{
    Foundation::{HWND, POINT, RECT},
    UI::WindowsAndMessaging::{
        GWLP_HWNDPARENT, GetCursorPos, GetForegroundWindow, GetWindowLongPtrW, GetWindowRect,
        HWND_TOP, IsIconic, IsWindowVisible, SW_HIDE, SWP_NOACTIVATE, SWP_SHOWWINDOW,
        SetWindowLongPtrW, SetWindowPos, ShowWindow,
    },
};

use crate::player::{
    engine::PlaybackEngine, pip::state::PipState, state::PlaybackStatus,
    surface::NativeVideoSurface,
};

use super::{
    OVERLAY_LABEL,
    layout::{overlay_height, status_uses_video_area},
    visibility::{CursorPosition, OverlayVisibility},
};

const OVERLAY_MENU_MIN_HEIGHT: f64 = 140.0;
const OVERLAY_MARGIN: f64 = 12.0;

const MENU_CLOSED_EVENT: &str = "player:overlay-menu-closed";

#[tauri::command]
pub async fn player_overlay_sync(window: WebviewWindow, enabled: bool) -> Result<(), String> {
    if !matches!(window.label(), "main" | "player-pip") {
        return Err("Fenêtre non autorisée.".into());
    }

    let (tx, rx) = oneshot::channel();

    let target = window.clone();

    window
        .run_on_main_thread(move || {
            // Only the active host drives the shared overlay. In particular,
            // late cleanup from the main WebView must not hide PiP controls.
            let is_pip = target.state::<PipState>().is_active();
            let result = if (target.label() == "player-pip") != is_pip {
                Ok(())
            } else if let Some(main) = target.get_webview_window("main") {
                synchronize(&main, enabled)
            } else {
                Err("Fenêtre principale introuvable.".into())
            };

            let _ = tx.send(result);
        })
        .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de synchroniser les contrôles.".to_string())?
}

#[tauri::command]
pub async fn player_overlay_set_menu_open(window: WebviewWindow, open: bool) -> Result<(), String> {
    if window.label() != OVERLAY_LABEL {
        return Err("Fenêtre non autorisée.".into());
    }

    let (tx, rx) = oneshot::channel();

    let target = window.clone();

    window
        .run_on_main_thread(move || {
            let result = set_menu_open(&target, open);

            let _ = tx.send(result);
        })
        .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de modifier le menu du lecteur.".to_string())?
}

fn set_menu_open(overlay: &WebviewWindow, open: bool) -> Result<(), String> {
    let main = overlay
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    let visibility = main.state::<OverlayVisibility>();

    let overlay_hwnd = overlay.hwnd().map_err(|error| error.to_string())?.0 as HWND;

    let overlay_visible = unsafe { IsWindowVisible(overlay_hwnd) } != 0;

    if !open {
        visibility.set_menu_open(false);

        if overlay_visible {
            synchronize(&main, true)?;
        }

        return Ok(());
    }

    if !overlay_visible {
        return Err("Les contrôles du lecteur sont masqués.".into());
    }

    let pip = main.state::<PipState>();

    if pip.is_active() {
        return Err("Le mini-lecteur est actuellement actif.".into());
    }

    let engine = main.state::<PlaybackEngine>();

    let snapshot = engine.snapshot();

    if !snapshot.initialized || snapshot.media.is_none() || !can_open_settings(snapshot.status) {
        return Err("Le média n'est pas prêt.".into());
    }

    visibility.set_menu_open(true);

    if let Err(error) = synchronize(&main, true) {
        visibility.set_menu_open(false);

        let _ = synchronize(&main, true);

        return Err(error);
    }

    if !visibility.is_menu_open() {
        return Err("Impossible d'afficher les paramètres du lecteur.".into());
    }

    Ok(())
}

// Called on the UI thread during native PiP movement and resizing.
pub(crate) fn synchronize_pip(app: &tauri::AppHandle) -> Result<(), String> {
    if !app.state::<PipState>().is_active() {
        return Ok(());
    }
    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;
    synchronize(&main, true)
}

fn synchronize(window: &WebviewWindow, enabled: bool) -> Result<(), String> {
    let overlay = window
        .get_webview_window(OVERLAY_LABEL)
        .ok_or_else(|| "Fenêtre overlay introuvable.".to_string())?;

    let overlay_hwnd = overlay.hwnd().map_err(|error| error.to_string())?.0 as HWND;

    let pip = window.state::<PipState>();
    let pip_window = window.get_webview_window(crate::player::pip::PIP_LABEL);
    let host = if pip.is_active() {
        pip_window.as_ref().unwrap_or(window)
    } else {
        window
    };
    let main_hwnd = host.hwnd().map_err(|error| error.to_string())?.0 as HWND;

    // Both handles belong to live Tauri windows. Only the UI thread changes
    // ownership; the existing overlay follows the host of the native video.
    unsafe {
        if GetWindowLongPtrW(overlay_hwnd, GWLP_HWNDPARENT) != main_hwnd as isize {
            SetWindowLongPtrW(overlay_hwnd, GWLP_HWNDPARENT, main_hwnd as isize);
            // The PiP host is topmost; its controls must be in the same band.
            overlay
                .set_always_on_top(pip.is_active())
                .map_err(|error| error.to_string())?;
        }
    }

    let visibility = window.state::<OverlayVisibility>();

    if !enabled || unsafe { IsIconic(main_hwnd) } != 0 || unsafe { IsWindowVisible(main_hwnd) } == 0
    {
        hide_and_reset(window, overlay_hwnd, &visibility);

        return Ok(());
    }

    // Do not display controls over another application.
    let foreground = unsafe { GetForegroundWindow() };

    if !pip.is_active() && foreground != main_hwnd && foreground != overlay_hwnd {
        hide_and_reset(window, overlay_hwnd, &visibility);

        return Ok(());
    }

    let surface = window.state::<NativeVideoSurface>();

    let Some(surface_handle) = surface.handle() else {
        hide_and_reset(window, overlay_hwnd, &visibility);

        return Ok(());
    };

    let surface_hwnd = surface_handle as HWND;

    if unsafe { IsWindowVisible(surface_hwnd) } == 0 {
        hide_and_reset(window, overlay_hwnd, &visibility);

        return Ok(());
    }

    let video_rect = get_rect(surface_hwnd)?;

    let overlay_rect = get_rect(overlay_hwnd)?;

    let cursor = get_cursor_position()?;

    let overlay_visible = unsafe { IsWindowVisible(overlay_hwnd) } != 0;

    let inside_video = contains_point(&video_rect, cursor);

    let inside_controls = overlay_visible && contains_point(&overlay_rect, cursor);

    let engine = window.state::<PlaybackEngine>();

    let snapshot = engine.snapshot();

    // Settings availability depends on playback status.
    let menu_available =
        snapshot.initialized && snapshot.media.is_some() && can_open_settings(snapshot.status);

    if visibility.is_menu_open() && !menu_available {
        dismiss_menu(window, &visibility);
    }

    let scale = host.scale_factor().map_err(|error| error.to_string())?;

    let margin = (OVERLAY_MARGIN * scale).round() as i32;

    let video_width = video_rect.right - video_rect.left;

    let video_height = video_rect.bottom - video_rect.top;

    let available_height = video_height - margin * 2;

    let width = video_width - margin * 2;

    if width <= 0 || available_height <= 0 {
        hide_and_reset(window, overlay_hwnd, &visibility);

        return Ok(());
    }

    // Reserve enough space for both the control bar
    // and the settings menu.
    let base_height = overlay_height(&snapshot, false);

    let minimum_menu_height =
        ((OVERLAY_MENU_MIN_HEIGHT + base_height - 58.0) * scale).round() as i32;

    if visibility.is_menu_open() && available_height < minimum_menu_height {
        dismiss_menu(window, &visibility);
    }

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

    // PiP controls follow hover, including while playback is paused or loading.
    let should_show = if pip.is_active() {
        inside_video
    } else {
        visibility.should_show(cursor, inside_video, inside_controls, force_visible)
    };

    if !should_show {
        hide(overlay_hwnd);

        return Ok(());
    }

    // Dynamic height according to the current media
    // and the settings menu state.
    let logical_height = overlay_height(&snapshot, visibility.is_menu_open());

    // Loading feedback must sit above the native video, not behind its HWND.
    let height = if pip.is_active() || status_uses_video_area(snapshot.status) {
        available_height
    } else {
        (logical_height * scale).round() as i32
    };

    let height = height.min(available_height);

    if height <= 0 {
        hide_and_reset(window, overlay_hwnd, &visibility);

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
            std::io::Error::last_os_error(),
        ));
    }

    Ok(())
}

fn can_open_settings(status: PlaybackStatus) -> bool {
    matches!(
        status,
        PlaybackStatus::Ready
            | PlaybackStatus::Playing
            | PlaybackStatus::Paused
            | PlaybackStatus::Buffering
    )
}

fn dismiss_menu(window: &WebviewWindow, visibility: &OverlayVisibility) {
    if visibility.is_menu_open() {
        visibility.set_menu_open(false);

        let _ = window.emit_to(OVERLAY_LABEL, MENU_CLOSED_EVENT, ());
    }
}

fn hide_and_reset(window: &WebviewWindow, hwnd: HWND, visibility: &OverlayVisibility) {
    hide(hwnd);

    dismiss_menu(window, visibility);

    visibility.reset();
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
            std::io::Error::last_os_error(),
        ));
    }

    Ok(rect)
}

fn hide(hwnd: HWND) {
    if unsafe { IsWindowVisible(hwnd) } != 0 {
        unsafe {
            ShowWindow(hwnd, SW_HIDE);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn settings_available_during_playback() {
        for status in [
            PlaybackStatus::Ready,
            PlaybackStatus::Playing,
            PlaybackStatus::Paused,
            PlaybackStatus::Buffering,
        ] {
            assert!(can_open_settings(status));
        }
    }

    #[test]
    fn settings_unavailable_without_active_media() {
        for status in [
            PlaybackStatus::Idle,
            PlaybackStatus::Loading,
            PlaybackStatus::Stopped,
            PlaybackStatus::Ended,
            PlaybackStatus::Error,
        ] {
            assert!(!can_open_settings(status));
        }
    }
}

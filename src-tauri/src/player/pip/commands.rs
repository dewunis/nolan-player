use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

use tokio::sync::oneshot;

use crate::player::{engine::PlaybackEngine, overlay::OVERLAY_LABEL, surface::NativeVideoSurface};

use super::{PIP_LABEL, state::PipState};

const PIP_MODE_EVENT: &str = "player:pip-mode";

#[tauri::command]
pub async fn player_pip_drag(window: WebviewWindow) -> Result<(), String> {
    if !matches!(window.label(), "player-pip" | "player-overlay") {
        return Err("Fenêtre non autorisée.".into());
    }
    run_on_main_thread(window.app_handle().clone(), |app| {
        if !app.state::<PipState>().is_active() {
            return Ok(());
        }
        app.get_webview_window(PIP_LABEL)
            .ok_or_else(|| "Mini-lecteur introuvable.".to_string())?
            .start_dragging()
            .map_err(|error| error.to_string())
    })
    .await
}

#[tauri::command]
pub async fn player_pip_open(window: WebviewWindow) -> Result<(), String> {
    if !matches!(window.label(), "main" | "player-overlay") {
        return Err("Fenêtre non autorisée.".into());
    }

    run_on_main_thread(window.app_handle().clone(), open).await
}

#[tauri::command]
pub async fn player_pip_restore(window: WebviewWindow) -> Result<(), String> {
    if !matches!(window.label(), "main" | "player-pip" | "player-overlay") {
        return Err("Fenêtre non autorisée.".into());
    }

    run_on_main_thread(window.app_handle().clone(), |app| restore(app, true)).await
}

#[tauri::command]
pub async fn player_pip_release(window: WebviewWindow) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Fenêtre non autorisée.".into());
    }

    run_on_main_thread(window.app_handle().clone(), |app| restore(app, false)).await
}

#[tauri::command]
pub fn player_pip_is_active(app: AppHandle) -> bool {
    app.state::<PipState>().is_active()
}

fn open(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<PipState>();

    if state.is_active() {
        return Ok(());
    }

    let engine = app.state::<PlaybackEngine>();

    if !engine.snapshot().status.is_active() {
        return Err("Aucune lecture active.".into());
    }

    let surface = app.state::<NativeVideoSurface>();

    if surface.handle().is_none() {
        return Err("La surface vidéo est indisponible.".into());
    }

    let previous_bounds = state
        .embedded_bounds()
        .ok_or_else(|| "Dimensions du lecteur principal indisponibles.".to_string())?;

    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    let pip = app
        .get_webview_window(PIP_LABEL)
        .ok_or_else(|| "Fenêtre Picture-in-Picture introuvable.".to_string())?;

    let main_hwnd = main.hwnd().map_err(|error| error.to_string())?.0 as usize;

    if let Some(overlay) = app.get_webview_window(OVERLAY_LABEL) {
        overlay.hide().map_err(|error| error.to_string())?;
    }

    state.set_active(true);

    let result = resize(app)
        .and_then(|_| pip.show().map_err(|error| error.to_string()))
        .and_then(|_| pip.set_focus().map_err(|error| error.to_string()));

    if let Err(error) = result {
        let rollback = surface.attach_to(
            main_hwnd,
            previous_bounds.x,
            previous_bounds.y,
            previous_bounds.width,
            previous_bounds.height,
        );

        if rollback.is_ok() {
            state.set_active(false);

            let _ = pip.hide();
        } else if let Err(rollback_error) = rollback {
            eprintln!("[PiP] Rollback failed: {rollback_error}");
        }

        return Err(error);
    }

    let _ = app.emit(PIP_MODE_EVENT, true);

    println!("[PiP] Picture-in-Picture enabled.");

    Ok(())
}

pub(super) fn resize(app: &AppHandle) -> Result<(), String> {
    let state = app.state::<PipState>();

    if !state.is_active() {
        return Ok(());
    }

    let pip = app
        .get_webview_window(PIP_LABEL)
        .ok_or_else(|| "Fenêtre Picture-in-Picture introuvable.".to_string())?;

    let hwnd = pip.hwnd().map_err(|error| error.to_string())?.0 as usize;

    let size = pip.inner_size().map_err(|error| error.to_string())?;

    let width = size.width as i32;
    let height = size.height as i32;

    if width <= 0 || height <= 0 {
        return Ok(());
    }

    let surface = app.state::<NativeVideoSurface>();

    surface.attach_to(hwnd, 0, 0, width, height)
}

pub(super) fn restore(app: &AppHandle, reveal_main: bool) -> Result<(), String> {
    let state = app.state::<PipState>();

    if !state.is_active() {
        return Ok(());
    }

    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    let pip = app
        .get_webview_window(PIP_LABEL)
        .ok_or_else(|| "Fenêtre Picture-in-Picture introuvable.".to_string())?;

    let bounds = state
        .embedded_bounds()
        .ok_or_else(|| "Dimensions du lecteur principal indisponibles.".to_string())?;

    let hwnd = main.hwnd().map_err(|error| error.to_string())?.0 as usize;

    let surface = app.state::<NativeVideoSurface>();

    surface.attach_to(hwnd, bounds.x, bounds.y, bounds.width, bounds.height)?;

    state.set_active(false);

    pip.hide().map_err(|error| error.to_string())?;

    if reveal_main {
        main.show().map_err(|error| error.to_string())?;

        main.unminimize().map_err(|error| error.to_string())?;

        main.set_focus().map_err(|error| error.to_string())?;
    } else {
        surface.hide()?;
    }

    let _ = app.emit(PIP_MODE_EVENT, false);

    println!("[PiP] Video restored to main window.");

    Ok(())
}

async fn run_on_main_thread<F>(app: AppHandle, operation: F) -> Result<(), String>
where
    F: FnOnce(&AppHandle) -> Result<(), String> + Send + 'static,
{
    let (tx, rx) = oneshot::channel();

    let target = app.clone();

    app.run_on_main_thread(move || {
        let result = operation(&target);

        let _ = tx.send(result);
    })
    .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible d'exécuter la commande Picture-in-Picture.".to_string())?
}

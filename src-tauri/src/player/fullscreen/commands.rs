use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

use tokio::sync::oneshot;

use crate::player::{engine::PlaybackEngine, pip::state::PipState, surface::NativeVideoSurface};

const FULLSCREEN_EVENT: &str = "player:fullscreen";

#[tauri::command]
pub async fn player_set_fullscreen(window: WebviewWindow, fullscreen: bool) -> Result<(), String> {
    if !matches!(window.label(), "main" | "player-overlay") {
        return Err("Fenêtre non autorisée.".into());
    }

    let app = window.app_handle().clone();
    let target = app.clone();

    let (tx, rx) = oneshot::channel();

    app.run_on_main_thread(move || {
        let result = set_fullscreen(&target, fullscreen);

        let _ = tx.send(result);
    })
    .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de modifier le mode plein écran.".to_string())?
}

#[tauri::command]
pub async fn player_is_fullscreen(app: AppHandle) -> Result<bool, String> {
    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    main.is_fullscreen().map_err(|error| error.to_string())
}

fn set_fullscreen(app: &AppHandle, fullscreen: bool) -> Result<(), String> {
    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    let pip = app.state::<PipState>();

    if fullscreen {
        if pip.is_active() {
            return Err("Quittez le mini-lecteur avant de passer en plein écran.".into());
        }

        let engine = app.state::<PlaybackEngine>();

        if engine.snapshot().media.is_none() {
            return Err("Aucun média sélectionné.".into());
        }

        let surface = app.state::<NativeVideoSurface>();

        if surface.handle().is_none() {
            return Err("Surface vidéo indisponible.".into());
        }
    }

    main.set_fullscreen(fullscreen)
        .map_err(|error| error.to_string())?;

    app.emit(FULLSCREEN_EVENT, fullscreen)
        .map_err(|error| error.to_string())?;

    println!("[Fullscreen] Enabled: {fullscreen}");

    Ok(())
}

use tauri::{Manager, WebviewWindow};

use tokio::sync::oneshot;

use crate::player::{
    engine::PlaybackEngine,
    pip::state::{EmbeddedBounds, PipState},
};

use super::{bounds::SurfaceBounds, windows::NativeVideoSurface};

#[tauri::command]
pub async fn player_surface_update(
    window: WebviewWindow,
    bounds: SurfaceBounds,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Fenêtre vidéo non autorisée.".into());
    }

    let bounds = bounds.to_physical()?;

    let (tx, rx) = oneshot::channel();

    let target = window.clone();

    window
        .run_on_main_thread(move || {
            let result = (|| -> Result<(), String> {
                let pip = target.state::<PipState>();

                let fullscreen = target.is_fullscreen().map_err(|error| error.to_string())?;

                // Keep embedded bounds separate from fullscreen.
                if !fullscreen {
                    pip.remember_bounds(EmbeddedBounds {
                        x: bounds.x,
                        y: bounds.y,
                        width: bounds.width,
                        height: bounds.height,
                    })?;
                }

                if pip.is_active() {
                    return Ok(());
                }

                let parent = target.hwnd().map_err(|error| error.to_string())?.0 as usize;

                let surface = target.state::<NativeVideoSurface>();

                surface.update_bounds(parent, bounds)?;

                if fullscreen {
                    surface.clear_rounded_corners()?;
                }

                let hwnd = surface
                    .handle()
                    .ok_or_else(|| "Surface vidéo introuvable.".to_string())?;

                let engine = target.state::<PlaybackEngine>();

                engine.set_window_handle(hwnd)?;

                Ok(())
            })();

            let _ = tx.send(result);
        })
        .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de positionner la surface vidéo.".to_string())?
}

#[tauri::command]
pub async fn player_surface_hide(window: WebviewWindow) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Fenêtre vidéo non autorisée.".into());
    }

    let (tx, rx) = oneshot::channel();

    let target = window.clone();

    window
        .run_on_main_thread(move || {
            let result = (|| -> Result<(), String> {
                let pip = target.state::<PipState>();

                if pip.is_active() {
                    return Ok(());
                }

                let surface = target.state::<NativeVideoSurface>();

                surface.hide()
            })();

            let _ = tx.send(result);
        })
        .map_err(|error| error.to_string())?;

    rx.await
        .map_err(|_| "Impossible de masquer la surface vidéo.".to_string())?
}

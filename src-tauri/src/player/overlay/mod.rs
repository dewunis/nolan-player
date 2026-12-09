pub mod commands;
mod visibility;
mod layout;

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

use visibility::OverlayVisibility;

pub const OVERLAY_LABEL: &str = "player-overlay";

pub fn initialize(app: &AppHandle) -> Result<(), String> {
    if !app.manage(OverlayVisibility::new()) {
        return Err("Le service de visibilité est déjà enregistré.".into());
    }

    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "Fenêtre principale introuvable.".to_string())?;

    WebviewWindowBuilder::new(app, OVERLAY_LABEL, WebviewUrl::App("index.html".into()))
        .parent(&main)
        .map_err(|error| error.to_string())?
        .title("Nolan Player Controls")
        .inner_size(640.0, 58.0)
        .decorations(false)
        .transparent(true)
        .resizable(false)
        .shadow(false)
        .skip_taskbar(true)
        .always_on_top(false)
        .focused(false)
        .visible(false)
        .build()
        .map_err(|error| error.to_string())?;

    println!("[Overlay] Player overlay initialized.");

    Ok(())
}

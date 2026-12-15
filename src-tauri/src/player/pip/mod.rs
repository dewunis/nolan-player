pub mod commands;
pub mod state;

use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

use state::PipState;

pub const PIP_LABEL: &str = "player-pip";

pub const PIP_WIDTH: f64 = 400.0;
pub const PIP_HEIGHT: f64 = 225.0;

pub fn initialize(app: &AppHandle) -> Result<(), String> {
    if !app.manage(PipState::new()) {
        return Err("Le service Picture-in-Picture est déjà enregistré.".into());
    }

    let window = WebviewWindowBuilder::new(app, PIP_LABEL, WebviewUrl::App("index.html".into()))
        .title("Mini-lecteur")
        .inner_size(PIP_WIDTH, PIP_HEIGHT)
        .min_inner_size(320.0, 180.0)
        .always_on_top(true)
        .resizable(true)
        .decorations(false)
        .maximizable(false)
        .minimizable(false)
        .skip_taskbar(true)
        .visible(false)
        .center()
        .build()
        .map_err(|error| error.to_string())?;

    let app_handle = app.clone();

    window.on_window_event(move |event| match event {
        WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. } => {
            let target = app_handle.clone();

            let _ = app_handle.run_on_main_thread(move || {
                if let Err(error) = commands::resize(&target) {
                    eprintln!("[PiP] Resize failed: {error}");
                }
                if let Err(error) = crate::player::overlay::commands::synchronize_pip(&target) {
                    eprintln!("[PiP] Overlay resize failed: {error}");
                }
            });
        }

        WindowEvent::Moved(_) => {
            let target = app_handle.clone();
            let _ = app_handle.run_on_main_thread(move || {
                if let Err(error) = crate::player::overlay::commands::synchronize_pip(&target) {
                    eprintln!("[PiP] Overlay move failed: {error}");
                }
            });
        }

        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();

            let target = app_handle.clone();

            let _ = app_handle.run_on_main_thread(move || {
                if let Err(error) = commands::restore(&target, true) {
                    eprintln!("[PiP] Restore failed: {error}");
                }
            });
        }

        _ => {}
    });

    println!("[PiP] Picture-in-Picture initialized.");

    Ok(())
}

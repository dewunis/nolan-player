use std::path::PathBuf;

use tauri::{AppHandle, Manager, path::BaseDirectory};

use super::{engine::PlaybackEngine, events::start_event_bridge};

#[cfg(target_os = "windows")]
use super::surface::NativeVideoSurface;

pub fn initialize(app: &AppHandle, pool: sqlx::SqlitePool) -> Result<(), String> {
    let library_path = resolve_library_path(app)?;

    if !library_path.is_file() {
        return Err("La bibliothèque native libmpv est introuvable.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        if !app.manage(NativeVideoSurface::new()) {
            return Err("La surface vidéo est déjà enregistrée.".to_string());
        }
    }

    let engine = PlaybackEngine::new(library_path);

    if !app.manage(engine.clone()) {
        return Err("Le moteur vidéo est déjà enregistré.".to_string());
    }

    start_event_bridge(app.clone(), &engine, pool);

    println!("[Player] Playback engine registered successfully.");

    Ok(())
}

fn resolve_library_path(app: &AppHandle) -> Result<PathBuf, String> {
    #[cfg(all(target_os = "windows", target_arch = "x86_64"))]
    {
        if cfg!(debug_assertions) {
            let development_path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
                .join("vendor")
                .join("libmpv")
                .join("windows")
                .join("x86_64")
                .join("libmpv-2.dll");

            if development_path.is_file() {
                return Ok(development_path);
            }
        }

        return app
            .path()
            .resolve("libmpv/libmpv-2.dll", BaseDirectory::Resource)
            .map_err(|_| "Impossible de localiser libmpv.".to_string());
    }

    #[cfg(not(all(target_os = "windows", target_arch = "x86_64")))]
    {
        let _ = app;

        Err("Le moteur vidéo ne prend pas encore en charge cette plateforme.".to_string())
    }
}

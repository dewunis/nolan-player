mod credentials;
mod database;
mod iptv;
mod player;
mod playlists;
mod system;

use iptv::sync::state::SyncState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_data_dir = app.path().app_local_data_dir()?;

            std::fs::create_dir_all(&app_data_dir)?;

            let database_path = app_data_dir.join("nolan-player.db");

            println!("[Database] Initializing: {}", database_path.display());

            let pool = tauri::async_runtime::block_on(database::initialize(&database_path))?;

            app.manage(pool);
            app.manage(SyncState::new(app.handle().clone()));

            println!("[Database] SQLite initialized successfully.");
            println!("[Database] Migrations applied successfully.");

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            credentials::save_credential,
            credentials::get_credential,
            credentials::delete_credential,
            playlists::commands::get_playlists,
            playlists::commands::get_playlist,
            playlists::commands::create_playlist,
            playlists::commands::delete_playlist,
            playlists::commands::import_playlists,
            iptv::commands::validate_iptv_credentials,
            iptv::commands::get_iptv_summary,
            iptv::sync::commands::sync_playlist,
            iptv::sync::commands::get_sync_status,
            iptv::queries::commands::get_categories,
            iptv::queries::commands::get_catalog_items,
            system::commands::exit_application,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

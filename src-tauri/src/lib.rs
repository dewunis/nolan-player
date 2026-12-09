mod credentials;
mod database;
mod iptv;
mod player;
mod playlists;
mod system;

use tauri::Manager;

use iptv::sync::state::SyncState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Initialize the application data directory.
            let app_data_dir = app.path().app_local_data_dir()?;

            std::fs::create_dir_all(&app_data_dir)?;

            // Initialize the SQLite database.
            let database_path = app_data_dir.join("nolan-player.db");

            println!("[Database] Initializing: {}", database_path.display());

            let pool = tauri::async_runtime::block_on(database::initialize(&database_path))?;

            // Register the database pool.
            app.manage(pool);

            // Register the IPTV synchronization state.
            app.manage(SyncState::new(app.handle().clone()));

            println!("[Database] SQLite initialized successfully.");

            println!("[Database] Migrations applied successfully.");

            // Initialize and register the playback engine.
            player::runtime::initialize(app.handle()).map_err(std::io::Error::other)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Secure credential storage
            credentials::save_credential,
            credentials::get_credential,
            credentials::delete_credential,
            // Playlist management
            playlists::commands::get_playlists,
            playlists::commands::get_playlist,
            playlists::commands::create_playlist,
            playlists::commands::delete_playlist,
            playlists::commands::import_playlists,
            // IPTV authentication and summary
            iptv::commands::validate_iptv_credentials,
            iptv::commands::get_iptv_summary,
            // IPTV synchronization
            iptv::sync::commands::sync_playlist,
            iptv::sync::commands::get_sync_status,
            // IPTV catalog queries
            iptv::queries::commands::get_categories,
            iptv::queries::commands::get_catalog_items,
            // Playback engine
            player::commands::player_load,
            player::commands::player_play,
            player::commands::player_pause,
            player::commands::player_stop,
            player::commands::player_set_volume,
            player::commands::player_set_mute,
            player::commands::player_get_snapshot,
            player::commands::player_shutdown,
            // Application lifecycle
            system::commands::exit_application,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Nolan Player");
}

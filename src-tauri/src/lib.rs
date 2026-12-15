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
            let app_data_dir = app.path().app_local_data_dir()?;

            std::fs::create_dir_all(&app_data_dir)?;

            let database_path = app_data_dir.join("nolan-player.db");

            println!("[Database] Initializing: {}", database_path.display());

            let pool = tauri::async_runtime::block_on(database::initialize(&database_path))?;

            app.manage(pool.clone());

            app.manage(SyncState::new(app.handle().clone()));

            println!("[Database] SQLite initialized successfully.");

            println!("[Database] Migrations applied successfully.");

            // Native playback engine
            player::runtime::initialize(app.handle(), pool.clone())
                .map_err(std::io::Error::other)?;

            // Player overlay
            #[cfg(target_os = "windows")]
            if let Err(error) = player::overlay::initialize(app.handle()) {
                eprintln!("[Overlay] Initialization failed: {error}");
            }

            // Picture-in-Picture
            #[cfg(target_os = "windows")]
            if let Err(error) = player::pip::initialize(app.handle()) {
                eprintln!("[PiP] Initialization failed: {error}");
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Secure credentials
            credentials::save_credential,
            credentials::get_credential,
            credentials::delete_credential,
            // Playlist management
            playlists::commands::get_playlists,
            playlists::commands::get_playlist,
            playlists::commands::create_playlist,
            playlists::commands::delete_playlist,
            playlists::commands::import_playlists,
            // IPTV authentication
            iptv::commands::validate_iptv_credentials,
            iptv::commands::get_iptv_summary,
            // Synchronization
            iptv::sync::commands::sync_playlist,
            iptv::sync::commands::get_sync_status,
            // Catalog
            iptv::queries::commands::get_categories,
            iptv::queries::commands::get_catalog_items,
            iptv::activity_commands::get_playback_progress,
            iptv::activity_commands::get_latest_series_progress,
            iptv::activity_commands::toggle_favorite,
            iptv::activity_commands::delete_history,
            iptv::activity_commands::get_favorites,
            iptv::activity_commands::get_activity_counts,
            // EPG
            iptv::epg::get_short_epg,
            // Movie details
            iptv::movies::commands::get_movie_details,
            // Serie details
            iptv::series::commands::get_series_details,
            // Playback engine
            player::commands::player_load,
            player::commands::player_play,
            player::commands::player_pause,
            player::commands::player_stop,
            // Volume
            player::commands::player_set_volume,
            player::commands::player_set_mute,
            // Audio and subtitle tracks
            player::commands::player_select_audio_track,
            player::commands::player_select_subtitle_track,
            // Advanced playback controls
            player::commands::player_seek_absolute,
            player::commands::player_seek_relative,
            player::commands::player_set_speed,
            // Playback state and lifecycle
            player::commands::player_get_snapshot,
            player::commands::player_shutdown,
            // Native video surface
            #[cfg(target_os = "windows")]
            player::surface::commands::player_surface_update,
            #[cfg(target_os = "windows")]
            player::surface::commands::player_surface_hide,
            // Player overlay
            #[cfg(target_os = "windows")]
            player::overlay::commands::player_overlay_sync,
            #[cfg(target_os = "windows")]
            player::overlay::commands::player_overlay_set_menu_open,
            // Picture-in-Picture
            #[cfg(target_os = "windows")]
            player::pip::commands::player_pip_open,
            player::pip::commands::player_pip_drag,
            #[cfg(target_os = "windows")]
            player::pip::commands::player_pip_restore,
            #[cfg(target_os = "windows")]
            player::pip::commands::player_pip_release,
            #[cfg(target_os = "windows")]
            player::pip::commands::player_pip_is_active,
            // Fullscreen
            #[cfg(target_os = "windows")]
            player::fullscreen::commands::player_set_fullscreen,
            #[cfg(target_os = "windows")]
            player::fullscreen::commands::player_is_fullscreen,
            // Application lifecycle
            system::commands::exit_application,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Nolan Player");
}

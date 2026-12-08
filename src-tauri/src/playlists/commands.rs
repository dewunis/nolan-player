use sqlx::SqlitePool;
use tauri::State;

use super::{models::Playlist, repository::PlaylistRepository};

#[tauri::command]
pub async fn get_playlists(pool: State<'_, SqlitePool>) -> Result<Vec<Playlist>, String> {
    PlaylistRepository::find_all(pool.inner())
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn get_playlist(
    pool: State<'_, SqlitePool>,
    id: String,
) -> Result<Option<Playlist>, String> {
    PlaylistRepository::find_by_id(pool.inner(), &id)
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn create_playlist(
    pool: State<'_, SqlitePool>,
    playlist: Playlist,
) -> Result<(), String> {
    PlaylistRepository::create(pool.inner(), &playlist)
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn delete_playlist(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    PlaylistRepository::delete(pool.inner(), &id)
        .await
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn import_playlists(
    pool: State<'_, SqlitePool>,
    playlists: Vec<Playlist>,
) -> Result<(), String> {
    PlaylistRepository::import_existing(pool.inner(), &playlists)
        .await
        .map_err(|error| error.to_string())
}

use sqlx::SqlitePool;
use tauri::State;

use crate::iptv::models::IptvSummary;

use super::{engine::SyncEngine, progress::SyncProgress, state::SyncState};

#[tauri::command]
pub async fn sync_playlist(
    pool: State<'_, SqlitePool>,
    state: State<'_, SyncState>,
    playlist_id: String,
) -> Result<IptvSummary, String> {
    SyncEngine::synchronize(pool.inner(), state.inner(), &playlist_id).await
}

#[tauri::command]
pub fn get_sync_status(state: State<'_, SyncState>, playlist_id: String) -> SyncProgress {
    state.get(&playlist_id)
}

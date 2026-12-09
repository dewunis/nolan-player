use sqlx::SqlitePool;
use tauri::State;

use super::{engine::PlaybackEngine, models::PlaybackRequest, state::PlaybackSnapshot};

#[tauri::command]
pub async fn player_load(
    engine: State<'_, PlaybackEngine>,
    pool: State<'_, SqlitePool>,
    request: PlaybackRequest,
) -> Result<(), String> {
    engine.load(pool.inner(), request).await
}

#[tauri::command]
pub async fn player_play(engine: State<'_, PlaybackEngine>) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.play()).await
}

#[tauri::command]
pub async fn player_pause(engine: State<'_, PlaybackEngine>) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.pause()).await
}

#[tauri::command]
pub async fn player_stop(engine: State<'_, PlaybackEngine>) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.stop()).await
}

#[tauri::command]
pub async fn player_set_volume(
    engine: State<'_, PlaybackEngine>,
    volume: u8,
) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.set_volume(volume)).await
}

#[tauri::command]
pub async fn player_set_mute(engine: State<'_, PlaybackEngine>, muted: bool) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.set_mute(muted)).await
}

#[tauri::command]
pub fn player_get_snapshot(engine: State<'_, PlaybackEngine>) -> Result<PlaybackSnapshot, String> {
    Ok(engine.snapshot())
}

#[tauri::command]
pub async fn player_shutdown(engine: State<'_, PlaybackEngine>) -> Result<(), String> {
    engine.shutdown().await
}

async fn run_blocking<F>(operation: F) -> Result<(), String>
where
    F: FnOnce() -> Result<(), String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(operation)
        .await
        .map_err(|_| "Impossible d'exécuter la commande du lecteur.".to_string())?
}

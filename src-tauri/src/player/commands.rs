use sqlx::SqlitePool;
use tauri::State;

use super::{engine::PlaybackEngine, models::PlaybackRequest, state::PlaybackSnapshot};

#[cfg(target_os = "windows")]
use super::surface::NativeVideoSurface;

#[tauri::command]
pub async fn player_load(
    engine: State<'_, PlaybackEngine>,
    pool: State<'_, SqlitePool>,
    request: PlaybackRequest,
    #[cfg(target_os = "windows")] surface: State<'_, NativeVideoSurface>,
) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let hwnd = surface
            .handle()
            .ok_or_else(|| "La surface vidéo n'est pas encore prête.".to_string())?;

        engine.set_window_handle(hwnd)?;

        engine.load(pool.inner(), request).await
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = (engine, pool, request);

        Err("La lecture native n'est pas encore disponible sur cette plateforme.".into())
    }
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
pub async fn player_select_audio_track(
    engine: State<'_, PlaybackEngine>,
    track_id: i64,
) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.select_audio_track(track_id)).await
}

#[tauri::command]
pub async fn player_select_subtitle_track(
    engine: State<'_, PlaybackEngine>,
    track_id: Option<i64>,
) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.select_subtitle_track(track_id)).await
}

#[tauri::command]
pub async fn player_seek_absolute(
    engine: State<'_, PlaybackEngine>,
    position: f64,
) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.seek_absolute(position)).await
}

#[tauri::command]
pub async fn player_seek_relative(
    engine: State<'_, PlaybackEngine>,
    offset: f64,
) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.seek_relative(offset)).await
}

#[tauri::command]
pub async fn player_set_speed(engine: State<'_, PlaybackEngine>, speed: f64) -> Result<(), String> {
    let engine = engine.inner().clone();

    run_blocking(move || engine.set_speed(speed)).await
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

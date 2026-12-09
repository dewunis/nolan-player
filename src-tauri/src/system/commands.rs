use tauri::{AppHandle, State};

use crate::player::engine::PlaybackEngine;

#[tauri::command]
pub async fn exit_application(
    app: AppHandle,
    engine: State<'_, PlaybackEngine>,
) -> Result<(), String> {
    engine.shutdown().await?;

    app.exit(0);

    Ok(())
}

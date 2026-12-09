use tauri::{AppHandle, Emitter};

use super::engine::PlaybackEngine;

pub const PLAYER_SNAPSHOT_EVENT: &str = "player:snapshot";

pub fn start_event_bridge(app: AppHandle, engine: &PlaybackEngine) {
    let mut receiver = engine.subscribe();

    tauri::async_runtime::spawn(async move {
        loop {
            let snapshot = { receiver.borrow_and_update().clone() };

            if let Err(error) = app.emit(PLAYER_SNAPSHOT_EVENT, snapshot) {
                eprintln!("[Player] Failed to emit snapshot: {error}");
            }

            if receiver.changed().await.is_err() {
                break;
            }
        }
    });
}

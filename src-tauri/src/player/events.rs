use tauri::{AppHandle, Emitter};

use tokio::sync::broadcast::error::RecvError;

use super::engine::PlaybackEngine;

pub const PLAYER_SNAPSHOT_EVENT: &str = "player:snapshot";

pub const PLAYER_INTERACTION_EVENT: &str = "player:interaction";

pub fn start_event_bridge(app: AppHandle, engine: &PlaybackEngine) {
    let mut receiver = engine.subscribe();

    let mut interactions = engine.subscribe_interactions();

    let snapshot_app = app.clone();

    // Playback snapshot bridge.
    tauri::async_runtime::spawn(async move {
        loop {
            let snapshot = { receiver.borrow_and_update().clone() };

            if let Err(error) = snapshot_app.emit(PLAYER_SNAPSHOT_EVENT, snapshot) {
                eprintln!("[Player] Failed to emit snapshot: {error}");
            }

            if receiver.changed().await.is_err() {
                break;
            }
        }
    });

    let interaction_engine = engine.clone();

    // Native player interaction bridge.
    tauri::async_runtime::spawn(async move {
        loop {
            match interactions.recv().await {
                Ok(interaction) => {
                    if !interaction_engine.is_interaction_current(&interaction) {
                        continue;
                    }

                    if let Err(error) =
                        app.emit_to("main", PLAYER_INTERACTION_EVENT, interaction.action)
                    {
                        eprintln!("[Player] Failed to emit interaction: {error}");
                    }
                }

                Err(RecvError::Lagged(count)) => {
                    eprintln!("[Player] Missed {count} interactions");
                }

                Err(RecvError::Closed) => {
                    break;
                }
            }
        }
    });
}

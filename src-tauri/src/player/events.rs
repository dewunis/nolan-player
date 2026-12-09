use tauri::{AppHandle, Emitter};

use sqlx::SqlitePool;
use std::time::{Duration, Instant};
use tokio::sync::broadcast::error::RecvError;

use crate::iptv::activity;
use crate::player::state::PlaybackStatus;

use super::engine::PlaybackEngine;

pub const PLAYER_SNAPSHOT_EVENT: &str = "player:snapshot";

pub const PLAYER_INTERACTION_EVENT: &str = "player:interaction";

pub const PLAYBACK_PROGRESS_SAVE_INTERVAL_SECONDS: u64 = 10;
pub const PLAYBACK_COMPLETION_RATIO: f64 = 0.95;

pub fn start_event_bridge(app: AppHandle, engine: &PlaybackEngine, pool: SqlitePool) {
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

    let mut activity_receiver = engine.subscribe();
    tauri::async_runtime::spawn(async move {
        let save_interval = Duration::from_secs(PLAYBACK_PROGRESS_SAVE_INTERVAL_SECONDS);
        let mut current_key: Option<(String, String, i64)> = None;
        let mut started = false;
        let mut last_save = Instant::now();
        loop {
            if activity_receiver.changed().await.is_err() {
                break;
            }
            let snapshot = activity_receiver.borrow_and_update().clone();
            let Some(media) = snapshot.media.as_ref() else {
                continue;
            };
            let key = (
                media.playlist_id.clone(),
                media.media_type.as_str().to_string(),
                media.media_id,
            );
            let is_vod = matches!(
                media.media_type,
                crate::player::models::PlaybackMediaType::Movie
                    | crate::player::models::PlaybackMediaType::Series
            );
            let began = snapshot.status == PlaybackStatus::Playing;
            if began && current_key.as_ref() != Some(&key) {
                current_key = Some(key.clone());
                started = true;
                last_save = Instant::now();
                if let Err(error) = activity::record_playback(&pool, &snapshot, false).await {
                    eprintln!("[Activity] Failed to record playback start: {error}");
                }
                continue;
            }
            if !started || current_key.as_ref() != Some(&key) {
                continue;
            }
            let completed = snapshot.status == PlaybackStatus::Ended
                || snapshot
                    .duration
                    .zip(snapshot.position)
                    .is_some_and(|(duration, position)| {
                        duration.is_finite()
                            && duration > 0.0
                            && position >= duration * PLAYBACK_COMPLETION_RATIO
                    });
            let final_state = matches!(
                snapshot.status,
                PlaybackStatus::Paused | PlaybackStatus::Stopped | PlaybackStatus::Ended
            );
            if is_vod && (final_state || last_save.elapsed() >= save_interval) {
                if let Err(error) = activity::record_playback(&pool, &snapshot, completed).await {
                    eprintln!("[Activity] Failed to persist playback progress: {error}");
                }
                last_save = Instant::now();
            }
            if matches!(
                snapshot.status,
                PlaybackStatus::Stopped | PlaybackStatus::Ended | PlaybackStatus::Error
            ) {
                started = false;
                current_key = None;
            }
        }
    });
}

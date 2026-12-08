use std::{collections::HashMap, sync::Mutex};

use tauri::{AppHandle, Emitter};

use super::progress::{SyncProgress, SyncStage};

const SYNC_PROGRESS_EVENT: &str = "iptv:sync-progress";

#[derive(Default)]
pub struct SyncState {
    entries: Mutex<HashMap<String, SyncProgress>>,
    app: Option<AppHandle>,
}

impl SyncState {
    pub fn new(app: AppHandle) -> Self {
        Self {
            entries: Mutex::new(HashMap::new()),
            app: Some(app),
        }
    }

    fn emit_progress(&self, progress: &SyncProgress) {
        if let Some(app) = &self.app {
            if let Err(error) = app.emit(SYNC_PROGRESS_EVENT, progress) {
                eprintln!("[Sync] Failed to emit progress: {}", error);
            }
        }
    }

    pub fn begin(&self, playlist_id: &str) -> Result<SyncGuard<'_>, String> {
        let mut entries = self
            .entries
            .lock()
            .unwrap_or_else(|error| error.into_inner());

        if let Some(entry) = entries.get(playlist_id) {
            if matches!(
                entry.stage,
                SyncStage::Authenticating | SyncStage::Downloading | SyncStage::Persisting
            ) {
                return Err("Cette playlist est déjà en cours de synchronisation.".into());
            }
        }

        let progress = SyncProgress {
            playlist_id: playlist_id.to_string(),
            stage: SyncStage::Authenticating,
            progress: 10,
            message: "Vérification du compte IPTV...".into(),
        };

        entries.insert(playlist_id.to_string(), progress.clone());

        self.emit_progress(&progress);

        drop(entries);

        Ok(SyncGuard {
            state: self,
            playlist_id: playlist_id.to_string(),
            finished: false,
        })
    }

    pub fn update(
        &self,
        playlist_id: &str,
        stage: SyncStage,
        progress: u8,
        message: impl Into<String>,
    ) {
        let progress = SyncProgress {
            playlist_id: playlist_id.to_string(),
            stage,
            progress,
            message: message.into(),
        };

        let mut entries = self
            .entries
            .lock()
            .unwrap_or_else(|error| error.into_inner());

        entries.insert(playlist_id.to_string(), progress.clone());

        self.emit_progress(&progress);
    }

    pub fn get(&self, playlist_id: &str) -> SyncProgress {
        let entries = self
            .entries
            .lock()
            .unwrap_or_else(|error| error.into_inner());

        entries
            .get(playlist_id)
            .cloned()
            .unwrap_or_else(|| SyncProgress {
                playlist_id: playlist_id.to_string(),
                stage: SyncStage::Idle,
                progress: 0,
                message: "En attente de synchronisation.".into(),
            })
    }
}

pub struct SyncGuard<'a> {
    state: &'a SyncState,
    playlist_id: String,
    finished: bool,
}

impl SyncGuard<'_> {
    pub fn complete(mut self) {
        self.state.update(
            &self.playlist_id,
            SyncStage::Completed,
            100,
            "Synchronisation terminée.",
        );

        self.finished = true;
    }

    pub fn fail(mut self, message: String) {
        self.state
            .update(&self.playlist_id, SyncStage::Failed, 0, message);

        self.finished = true;
    }
}

impl Drop for SyncGuard<'_> {
    fn drop(&mut self) {
        if !self.finished {
            self.state.update(
                &self.playlist_id,
                SyncStage::Failed,
                0,
                "Synchronisation interrompue.",
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn initial_state_is_idle() {
        let state = SyncState::default();

        let progress = state.get("playlist-1");

        assert!(matches!(progress.stage, SyncStage::Idle));
    }

    #[test]
    fn prevent_duplicate_synchronization() {
        let state = SyncState::default();

        let first = state.begin("playlist-1").unwrap();

        assert!(state.begin("playlist-1").is_err());

        first.complete();
    }

    #[test]
    fn allow_different_playlists() {
        let state = SyncState::default();

        let first = state.begin("playlist-1").unwrap();
        let second = state.begin("playlist-2").unwrap();

        first.complete();
        second.complete();
    }

    #[test]
    fn complete_synchronization() {
        let state = SyncState::default();

        let guard = state.begin("playlist-1").unwrap();

        guard.complete();

        let progress = state.get("playlist-1");

        assert!(matches!(progress.stage, SyncStage::Completed));

        assert_eq!(progress.progress, 100);
    }

    #[test]
    fn interrupted_synchronization_is_released() {
        let state = SyncState::default();

        {
            let _guard = state.begin("playlist-1").unwrap();
        }

        let progress = state.get("playlist-1");

        assert!(matches!(progress.stage, SyncStage::Failed));

        assert!(state.begin("playlist-1").is_ok());
    }
}

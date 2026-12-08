use std::time::Instant;

use sqlx::SqlitePool;

use crate::{
    credentials::get_credential,
    iptv::{
        auth::{authenticate, ensure_active},
        catalog_service::CatalogService,
        client::XtreamClient,
        models::IptvSummary,
        repositories::{CatalogRepository, SummaryRepository},
    },
    playlists::repository::PlaylistRepository,
};

use super::{progress::SyncStage, state::SyncState};

pub struct SyncEngine;

impl SyncEngine {
    pub async fn synchronize(
        pool: &SqlitePool,
        state: &SyncState,
        playlist_id: &str,
    ) -> Result<IptvSummary, String> {
        let guard = state.begin(playlist_id)?;

        let started = Instant::now();

        let result = Self::execute(pool, state, playlist_id).await;

        match result {
            Ok(summary) => {
                guard.complete();

                println!("[Sync] Completed in {:?}", started.elapsed());

                Ok(summary)
            }

            Err(error) => {
                guard.fail(error.clone());

                eprintln!("[Sync] Synchronization failed.");

                Err(error)
            }
        }
    }

    async fn execute(
        pool: &SqlitePool,
        state: &SyncState,
        playlist_id: &str,
    ) -> Result<IptvSummary, String> {
        // 1. Load playlist

        let playlist = PlaylistRepository::find_by_id(pool, playlist_id)
            .await
            .map_err(|_| "Impossible de récupérer la playlist.".to_string())?
            .ok_or_else(|| "Liste de lecture introuvable.".to_string())?;

        // 2. Load credentials

        let key = format!("playlist:{}", playlist.id);

        let password = tauri::async_runtime::spawn_blocking(move || get_credential(key))
            .await
            .map_err(|_| "Erreur du coffre sécurisé.".to_string())??
            .ok_or_else(|| "Mot de passe introuvable.".to_string())?;

        // 3. Create IPTV client

        let client = XtreamClient::new(&playlist.server_url, playlist.username, password)?;

        // 4. Authenticate

        state.update(
            playlist_id,
            SyncStage::Authenticating,
            10,
            "Vérification de l'abonnement IPTV...",
        );

        let account = authenticate(&client).await?;

        ensure_active(&account)?;

        // 5. Download catalog

        state.update(
            playlist_id,
            SyncStage::Downloading,
            25,
            "Téléchargement du catalogue IPTV...",
        );

        let download_started = Instant::now();

        let catalog = CatalogService::fetch(&client).await?;

        println!("[Sync] Download duration: {:?}", download_started.elapsed());

        let statistics = catalog.statistics();

        // 6. Protect previous catalog

        if catalog.total_items() == 0 {
            return Err("Le serveur IPTV a retourné un catalogue vide.".into());
        }

        let previous = SummaryRepository::find(pool, playlist_id)
            .await
            .map_err(|_| "Impossible de vérifier le catalogue local.".to_string())?;

        if let Some(previous) = previous {
            let old = previous.statistics;

            if (old.channels > 0 && statistics.channels == 0)
                || (old.movies > 0 && statistics.movies == 0)
                || (old.series > 0 && statistics.series == 0)
            {
                return Err("Le nouveau catalogue semble incomplet. \
                     Les anciennes données ont été conservées."
                    .into());
            }
        }

        // 7. Persist catalog

        state.update(
            playlist_id,
            SyncStage::Persisting,
            80,
            "Enregistrement du catalogue...",
        );

        let persistence_started = Instant::now();

        CatalogRepository::replace(pool, playlist_id, &account, &catalog)
            .await
            .map_err(|error| {
                eprintln!("[Sync] Persistence failed: {}", error);

                "Impossible d'enregistrer le catalogue IPTV.".to_string()
            })?;

        println!(
            "[Sync] Persistence duration: {:?}",
            persistence_started.elapsed()
        );

        println!("[Sync] Total items: {}", catalog.total_items());

        // 8. Return result

        Ok(IptvSummary {
            account,
            statistics,
        })
    }
}

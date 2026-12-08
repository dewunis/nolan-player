use std::time::Instant;

use sqlx::SqlitePool;
use tauri::State;

use crate::{credentials::get_credential, playlists::repository::PlaylistRepository};

use super::{
    auth::{authenticate, ensure_active},
    catalog_service::CatalogService,
    client::XtreamClient,
    models::{IptvAccount, IptvSummary},
    repositories::CatalogRepository,
};

#[tauri::command]
pub async fn validate_iptv_credentials(
    server_url: String,
    username: String,
    password: String,
) -> Result<IptvAccount, String> {
    let client = XtreamClient::new(&server_url, username, password)?;

    let account = authenticate(&client).await?;

    ensure_active(&account)?;

    Ok(account)
}

#[tauri::command]
pub async fn get_iptv_summary(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
) -> Result<IptvSummary, String> {
    let playlist = PlaylistRepository::find_by_id(pool.inner(), &playlist_id)
        .await
        .map_err(|_| "Impossible de récupérer la playlist.".to_string())?
        .ok_or_else(|| "Liste de lecture introuvable.".to_string())?;

    let key = format!("playlist:{}", playlist.id);

    let password = tauri::async_runtime::spawn_blocking(move || get_credential(key))
        .await
        .map_err(|_| "Erreur du coffre sécurisé.".to_string())??
        .ok_or_else(|| "Mot de passe introuvable.".to_string())?;

    let client = XtreamClient::new(&playlist.server_url, playlist.username, password)?;

    let account = authenticate(&client).await?;

    ensure_active(&account)?;

    // Fetch remote catalog
    let download_started = Instant::now();

    let catalog = CatalogService::fetch(&client).await?;

    let download_duration = download_started.elapsed();

    let statistics = catalog.statistics();

    println!("[Catalog] Successfully loaded.");

    println!("[Catalog] Channels: {}", statistics.channels);

    println!("[Catalog] Movies: {}", statistics.movies);

    println!("[Catalog] Series: {}", statistics.series);

    println!("[Catalog] Total items: {}", catalog.total_items());

    println!("[Catalog] Total categories: {}", catalog.total_categories());

    println!("[Catalog] Download duration: {:?}", download_duration);

    // Persist catalog in SQLite
    let persistence_started = Instant::now();

    println!("[Database] Saving catalog...");

    CatalogRepository::replace(pool.inner(), &playlist_id, &account, &catalog)
        .await
        .map_err(|error| {
            eprintln!("[Database] Catalog persistence failed: {}", error);

            "Impossible d'enregistrer le catalogue IPTV.".to_string()
        })?;

    println!("[Database] Catalog saved successfully.");

    println!(
        "[Database] Persistence duration: {:?}",
        persistence_started.elapsed()
    );

    Ok(IptvSummary {
        account,
        statistics,
    })
}

use serde_json::Value;
use sqlx::SqlitePool;
use tauri::State;

use super::{
    auth::{authenticate, ensure_active},
    client::XtreamClient,
    models::{IptvAccount, IptvStatistics, IptvSummary},
};

use crate::{credentials::get_credential, playlists::repository::PlaylistRepository};

fn count_items(value: &Value, label: &str) -> Result<usize, String> {
    value
        .as_array()
        .map(|items| items.len())
        .ok_or_else(|| format!("Catalogue {label} invalide."))
}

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

    let (channels, movies, series) = tokio::try_join!(
        client.request(Some("get_live_streams")),
        client.request(Some("get_vod_streams")),
        client.request(Some("get_series")),
    )?;

    Ok(IptvSummary {
        account,

        statistics: IptvStatistics {
            channels: count_items(&channels, "TV")?,
            movies: count_items(&movies, "films")?,
            series: count_items(&series, "séries")?,
        },
    })
}

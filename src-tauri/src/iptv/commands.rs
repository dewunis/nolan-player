use sqlx::SqlitePool;
use tauri::State;

use super::{
    auth::{authenticate, ensure_active},
    client::XtreamClient,
    models::{IptvAccount, IptvSummary},
    repositories::SummaryRepository,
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
) -> Result<Option<IptvSummary>, String> {
    SummaryRepository::find(pool.inner(), &playlist_id)
        .await
        .map_err(|error| {
            eprintln!("[Database] Summary query failed: {}", error);

            "Impossible de récupérer les statistiques locales.".to_string()
        })
}

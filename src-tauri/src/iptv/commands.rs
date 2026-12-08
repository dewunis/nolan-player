
use serde_json::Value;

use super::client::XtreamClient;

use super::models::{
    IptvAccount,
    IptvStatistics,
    IptvSummary,
};

use crate::credentials::get_credential;

fn parse_expiration(
    value: Option<&Value>,
) -> Result<Option<i64>, String> {
    match value {
        Some(Value::Null) | None => Ok(None),

        Some(Value::Number(number)) => number
            .as_i64()
            .map(Some)
            .ok_or_else(|| "Date d'expiration invalide.".into()),

        Some(Value::String(value)) => value
            .parse::<i64>()
            .map(Some)
            .map_err(|_| "Date d'expiration invalide.".into()),

        _ => Err("Date d'expiration invalide.".into()),
    }
}

fn count_items(
    value: &Value,
    label: &str,
) -> Result<usize, String> {
    value
        .as_array()
        .map(|items| items.len())
        .ok_or_else(|| format!("Catalogue {label} invalide."))
}

#[tauri::command]
pub async fn get_iptv_summary(
    playlist_id: String,
    server_url: String,
    username: String,
) -> Result<IptvSummary, String> {
    let key = format!("playlist:{}", playlist_id);

    let password = tauri::async_runtime::spawn_blocking(
        move || get_credential(key)
    )
    .await
    .map_err(|_| "Erreur du coffre sécurisé.".to_string())??
    .ok_or_else(|| {
        "Mot de passe introuvable. Ajoutez de nouveau la playlist."
            .to_string()
    })?;

    let client = XtreamClient::new(
        &server_url,
        username,
        password,
    )?;

    let account_response = client.request(None).await?;

    let user_info = account_response
        .get("user_info")
        .ok_or("Informations du compte introuvables.")?;

    let authenticated = matches!(
        user_info.get("auth"),
        Some(Value::Number(n)) if n.as_i64() == Some(1)
    ) || matches!(
        user_info.get("auth"),
        Some(Value::String(s)) if s == "1"
    ) || matches!(
        user_info.get("auth"),
        Some(Value::Bool(true))
    );

    if !authenticated {
        return Err("Identifiants IPTV incorrects ou accès refusé.".into());
    }

    let status = user_info
        .get("status")
        .and_then(Value::as_str)
        .unwrap_or("Unknown")
        .to_string();

    let expires_at = parse_expiration(
        user_info.get("exp_date")
    )?;

    if !status.eq_ignore_ascii_case("active") {
        return Err(format!(
            "L'abonnement IPTV n'est pas actif : {}.",
            status
        ));
    }

    let (channels, movies, series) = tokio::try_join!(
        client.request(Some("get_live_streams")),
        client.request(Some("get_vod_streams")),
        client.request(Some("get_series")),
    )?;

    Ok(IptvSummary {
        account: IptvAccount {
            status,
            expires_at,
        },

        statistics: IptvStatistics {
            channels: count_items(&channels, "TV")?,
            movies: count_items(&movies, "films")?,
            series: count_items(&series, "séries")?,
        },
    })
}
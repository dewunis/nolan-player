use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Serialize;
use serde_json::Value;
use sqlx::SqlitePool;
use tauri::State;

use crate::{credentials::get_credential, playlists::repository::PlaylistRepository};

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct EpgProgram {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub start_timestamp: i64,
    pub end_timestamp: i64,
}

fn text(value: Option<&Value>) -> Option<String> {
    match value {
        Some(Value::String(value)) if !value.trim().is_empty() => Some(value.clone()),
        Some(Value::Number(value)) => Some(value.to_string()),
        _ => None,
    }
}

fn decode_text(value: Option<&Value>) -> Option<String> {
    let value = text(value)?;
    let decoded = STANDARD.decode(value.as_bytes()).ok().and_then(|bytes| {
        String::from_utf8(bytes).ok().filter(|decoded| {
            !decoded.is_empty()
                && decoded.chars().all(|character| {
                    !character.is_control() || matches!(character, '\n' | '\r' | '\t')
                })
        })
    });

    decoded.or(Some(value))
}

fn timestamp(value: Option<&Value>) -> Option<i64> {
    text(value)?.trim().parse::<i64>().ok()
}

pub fn normalize_response(response: &Value) -> Vec<EpgProgram> {
    let entries = response
        .as_array()
        .or_else(|| response.get("epg_listings").and_then(Value::as_array))
        .or_else(|| response.get("data").and_then(Value::as_array))
        .into_iter()
        .flatten();

    let mut programs: Vec<_> = entries
        .filter_map(|entry| {
            let title = decode_text(entry.get("title").or_else(|| entry.get("name")))?;
            let start_timestamp =
                timestamp(entry.get("start_timestamp").or_else(|| entry.get("start")))?;
            let end_timestamp =
                timestamp(entry.get("stop_timestamp").or_else(|| entry.get("end")))?;

            if title.trim().is_empty() || end_timestamp <= start_timestamp {
                return None;
            }

            Some(EpgProgram {
                id: text(entry.get("id").or_else(|| entry.get("epg_id")))
                    .unwrap_or_else(|| format!("{start_timestamp}-{end_timestamp}")),
                title,
                description: decode_text(entry.get("description"))
                    .filter(|value| !value.trim().is_empty()),
                start_timestamp,
                end_timestamp,
            })
        })
        .collect();

    programs.sort_by_key(|program| (program.start_timestamp, program.end_timestamp));
    programs
}

#[tauri::command]
pub async fn get_short_epg(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    stream_id: i64,
    limit: Option<u32>,
) -> Result<Vec<EpgProgram>, String> {
    if stream_id <= 0 {
        return Err("Identifiant de chaîne invalide.".into());
    }

    let playlist = PlaylistRepository::find_by_id(pool.inner(), &playlist_id)
        .await
        .map_err(|_| "Impossible de récupérer la playlist.".to_string())?
        .ok_or_else(|| "Playlist introuvable.".to_string())?;
    let key = format!("playlist:{}", playlist.id);
    let password = tauri::async_runtime::spawn_blocking(move || get_credential(key))
        .await
        .map_err(|_| "Erreur du coffre sécurisé.".to_string())??
        .ok_or_else(|| "Mot de passe introuvable.".to_string())?;
    let client =
        super::client::XtreamClient::new(&playlist.server_url, playlist.username, password)?;
    let stream_id = stream_id.to_string();
    let limit = limit.unwrap_or(10).clamp(1, 30).to_string();
    let response = client
        .request_with_params(
            Some("get_short_epg"),
            &[("stream_id", &stream_id), ("limit", &limit)],
        )
        .await?;

    Ok(normalize_response(&response))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn normalizes_encoded_epg_entries_and_ignores_invalid_times() {
        let response = json!({
            "epg_listings": [
                { "id": "2", "title": "VGVzdCBzaG93", "start_timestamp": "200", "stop_timestamp": "300", "description": "RGVzY3JpcHRpb24=" },
                { "id": "bad", "title": "Invalid", "start_timestamp": 400, "stop_timestamp": 400 },
                { "id": "1", "title": "Earlier", "start_timestamp": 100, "stop_timestamp": 150 }
            ]
        });

        let programs = normalize_response(&response);
        assert_eq!(programs.len(), 2);
        assert_eq!(programs[0].title, "Earlier");
        assert_eq!(programs[1].title, "Test show");
        assert_eq!(programs[1].description.as_deref(), Some("Description"));
    }

    #[test]
    fn accepts_empty_or_unknown_provider_responses() {
        assert!(normalize_response(&json!([])).is_empty());
        assert!(normalize_response(&json!({ "epg_listings": null })).is_empty());
    }
}

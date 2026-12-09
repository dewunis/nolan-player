use sqlx::SqlitePool;
use tauri::State;

use super::{
    activity::{self, Favorite, PlaybackProgress},
    queries::models::MediaType,
};

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityCounts {
    pub live_recent: i64,
    pub movie_recent: i64,
    pub series_recent: i64,
    pub live_favorites: i64,
    pub movie_favorites: i64,
    pub series_favorites: i64,
}

#[tauri::command]
pub async fn get_activity_counts(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
) -> Result<ActivityCounts, String> {
    let series_recent = sqlx::query_scalar::<_, i64>("SELECT COUNT(DISTINCT s.series_id) FROM series s JOIN playback_history h ON h.playlist_id = s.playlist_id AND h.media_type = 'series' AND h.parent_series_id = s.series_id WHERE s.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?;
    Ok(ActivityCounts {
        live_recent: sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM channels c JOIN playback_history h ON h.playlist_id = c.playlist_id AND h.media_type = 'live' AND h.media_id = c.stream_id WHERE c.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?,
        movie_recent: sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM movies m JOIN playback_history h ON h.playlist_id = m.playlist_id AND h.media_type = 'movie' AND h.media_id = m.stream_id WHERE m.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?,
        series_recent,
        live_favorites: sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM channels c JOIN favorites f ON f.playlist_id = c.playlist_id AND f.media_type = 'live' AND f.media_id = c.stream_id WHERE c.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?,
        movie_favorites: sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM movies m JOIN favorites f ON f.playlist_id = m.playlist_id AND f.media_type = 'movie' AND f.media_id = m.stream_id WHERE m.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?,
        series_favorites: sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM series s JOIN favorites f ON f.playlist_id = s.playlist_id AND f.media_type = 'series' AND f.media_id = s.series_id WHERE s.playlist_id = ?").bind(&playlist_id).fetch_one(pool.inner()).await.map_err(|e| e.to_string())?,
    })
}

#[tauri::command]
pub async fn get_playback_progress(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    media_type: MediaType,
    media_id: i64,
) -> Result<Option<PlaybackProgress>, String> {
    let media_type = match media_type {
        MediaType::Live => crate::player::models::PlaybackMediaType::Live,
        MediaType::Movie => crate::player::models::PlaybackMediaType::Movie,
        MediaType::Series => crate::player::models::PlaybackMediaType::Series,
    };
    activity::get_progress(pool.inner(), &playlist_id, media_type, media_id)
        .await
        .map_err(|_| "Impossible de récupérer la progression.".into())
}

#[tauri::command]
pub async fn get_latest_series_progress(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    series_id: i64,
) -> Result<Option<PlaybackProgress>, String> {
    activity::get_latest_series_progress(pool.inner(), &playlist_id, series_id)
        .await
        .map_err(|_| "Impossible de récupérer la progression de la série.".into())
}

#[tauri::command]
pub async fn toggle_favorite(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    media_type: MediaType,
    media_id: i64,
) -> Result<bool, String> {
    let media_type = match media_type {
        MediaType::Live => crate::player::models::PlaybackMediaType::Live,
        MediaType::Movie => crate::player::models::PlaybackMediaType::Movie,
        MediaType::Series => crate::player::models::PlaybackMediaType::Series,
    };
    activity::toggle_favorite(pool.inner(), &playlist_id, media_type, media_id)
        .await
        .map_err(|_| "Impossible de modifier le favori.".into())
}

#[tauri::command]
pub async fn delete_history(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    media_type: Option<MediaType>,
    media_id: Option<i64>,
) -> Result<(), String> {
    let media_type = media_type.map(|value| match value {
        MediaType::Live => crate::player::models::PlaybackMediaType::Live,
        MediaType::Movie => crate::player::models::PlaybackMediaType::Movie,
        MediaType::Series => crate::player::models::PlaybackMediaType::Series,
    });
    activity::delete_history(pool.inner(), &playlist_id, media_type, media_id)
        .await
        .map_err(|_| "Impossible d'effacer l'historique.".into())
}

#[tauri::command]
pub async fn get_favorites(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    media_type: Option<MediaType>,
) -> Result<Vec<Favorite>, String> {
    let media_type = media_type.map(|value| match value {
        MediaType::Live => "live",
        MediaType::Movie => "movie",
        MediaType::Series => "series",
    });
    let rows = sqlx::query_as::<_, Favorite>(
        "SELECT playlist_id, media_type, media_id, created_at
         FROM favorites
         WHERE playlist_id = ? AND (? IS NULL OR media_type = ?)
         ORDER BY created_at DESC, media_id DESC",
    )
    .bind(&playlist_id)
    .bind(media_type)
    .bind(media_type)
    .fetch_all(pool.inner())
    .await
    .map_err(|_| "Impossible de récupérer les favoris.".to_string())?;
    Ok(rows)
}

use sqlx::SqlitePool;

use crate::player::{
    models::PlaybackMediaType,
    state::{PlaybackSnapshot, PlaybackStatus},
};

#[derive(Debug, Clone, sqlx::FromRow, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackProgress {
    pub playlist_id: String,
    pub media_type: String,
    pub media_id: i64,
    pub parent_series_id: Option<i64>,
    pub position_seconds: Option<f64>,
    pub duration_seconds: Option<f64>,
    pub completed: bool,
    pub last_played_at: i64,
}

#[derive(Debug, Clone, sqlx::FromRow, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Favorite {
    pub playlist_id: String,
    pub media_type: String,
    pub media_id: i64,
    pub created_at: i64,
}

pub async fn record_playback(
    pool: &SqlitePool,
    snapshot: &PlaybackSnapshot,
    completed: bool,
) -> Result<(), sqlx::Error> {
    let Some(media) = snapshot.media.as_ref() else {
        return Ok(());
    };

    if !matches!(
        snapshot.status,
        PlaybackStatus::Playing
            | PlaybackStatus::Paused
            | PlaybackStatus::Buffering
            | PlaybackStatus::Ended
            | PlaybackStatus::Stopped
    ) {
        return Ok(());
    }

    let parent_series_id = if media.media_type == PlaybackMediaType::Series {
        sqlx::query_scalar::<_, Option<i64>>(
            "SELECT series_id
             FROM series_episodes
             WHERE playlist_id = ? AND episode_id = ?",
        )
        .bind(&media.playlist_id)
        .bind(media.media_id)
        .fetch_optional(pool)
        .await?
        .flatten()
    } else {
        None
    };

    let position = snapshot
        .position
        .filter(|value| value.is_finite() && *value >= 0.0);
    let duration = snapshot
        .duration
        .filter(|value| value.is_finite() && *value > 0.0);

    sqlx::query(
        "INSERT INTO playback_history (
            playlist_id, media_type, media_id, parent_series_id,
            first_played_at, last_played_at, position_seconds,
            duration_seconds, completed
        ) VALUES (?, ?, ?, ?, unixepoch(), unixepoch(), ?, ?, ?)
        ON CONFLICT (playlist_id, media_type, media_id) DO UPDATE SET
            parent_series_id = COALESCE(excluded.parent_series_id, playback_history.parent_series_id),
            last_played_at = excluded.last_played_at,
            position_seconds = COALESCE(excluded.position_seconds, playback_history.position_seconds),
            duration_seconds = COALESCE(excluded.duration_seconds, playback_history.duration_seconds),
            completed = CASE WHEN excluded.completed = 1 THEN 1 ELSE playback_history.completed END",
    )
    .bind(&media.playlist_id)
    .bind(media.media_type.as_str())
    .bind(media.media_id)
    .bind(parent_series_id)
    .bind(position)
    .bind(duration)
    .bind(completed)
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn get_progress(
    pool: &SqlitePool,
    playlist_id: &str,
    media_type: PlaybackMediaType,
    media_id: i64,
) -> Result<Option<PlaybackProgress>, sqlx::Error> {
    sqlx::query_as::<_, PlaybackProgress>(
        "SELECT playlist_id, media_type, media_id, parent_series_id,
                position_seconds, duration_seconds, completed, last_played_at
         FROM playback_history
         WHERE playlist_id = ? AND media_type = ? AND media_id = ?",
    )
    .bind(playlist_id)
    .bind(media_type.as_str())
    .bind(media_id)
    .fetch_optional(pool)
    .await
}

pub async fn get_latest_series_progress(
    pool: &SqlitePool,
    playlist_id: &str,
    series_id: i64,
) -> Result<Option<PlaybackProgress>, sqlx::Error> {
    sqlx::query_as::<_, PlaybackProgress>(
        "SELECT playlist_id, media_type, media_id, parent_series_id,
                position_seconds, duration_seconds, completed, last_played_at
         FROM playback_history
         WHERE playlist_id = ? AND media_type = 'series' AND parent_series_id = ?
         ORDER BY last_played_at DESC
         LIMIT 1",
    )
    .bind(playlist_id)
    .bind(series_id)
    .fetch_optional(pool)
    .await
}

pub async fn toggle_favorite(
    pool: &SqlitePool,
    playlist_id: &str,
    media_type: PlaybackMediaType,
    media_id: i64,
) -> Result<bool, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let exists = sqlx::query_scalar::<_, i64>(
        "SELECT 1 FROM favorites WHERE playlist_id = ? AND media_type = ? AND media_id = ?",
    )
    .bind(playlist_id)
    .bind(media_type.as_str())
    .bind(media_id)
    .fetch_optional(&mut *tx)
    .await?
    .is_some();

    if exists {
        sqlx::query(
            "DELETE FROM favorites WHERE playlist_id = ? AND media_type = ? AND media_id = ?",
        )
        .bind(playlist_id)
        .bind(media_type.as_str())
        .bind(media_id)
        .execute(&mut *tx)
        .await?;
    } else {
        sqlx::query("INSERT INTO favorites (playlist_id, media_type, media_id) VALUES (?, ?, ?)")
            .bind(playlist_id)
            .bind(media_type.as_str())
            .bind(media_id)
            .execute(&mut *tx)
            .await?;
    }

    tx.commit().await?;
    Ok(!exists)
}

pub async fn delete_history(
    pool: &SqlitePool,
    playlist_id: &str,
    media_type: Option<PlaybackMediaType>,
    media_id: Option<i64>,
) -> Result<(), sqlx::Error> {
    match (media_type, media_id) {
        (Some(media_type), Some(media_id)) => sqlx::query(
            "DELETE FROM playback_history WHERE playlist_id = ? AND media_type = ? AND media_id = ?",
        )
        .bind(playlist_id)
        .bind(media_type.as_str())
        .bind(media_id)
        .execute(pool)
        .await?,
        (Some(media_type), None) => sqlx::query(
            "DELETE FROM playback_history WHERE playlist_id = ? AND media_type = ?",
        )
        .bind(playlist_id)
        .bind(media_type.as_str())
        .execute(pool)
        .await?,
        (None, None) => sqlx::query("DELETE FROM playback_history WHERE playlist_id = ?")
            .bind(playlist_id)
            .execute(pool)
            .await?,
        (None, Some(_)) => return Err(sqlx::Error::Protocol("media_type is required".into())),
    };
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::player::state::PlaybackMedia;

    async fn setup_database() -> SqlitePool {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();

        sqlx::migrate!("./migrations").run(&pool).await.unwrap();

        for playlist_id in ["playlist-1", "playlist-2"] {
            sqlx::query(
                "INSERT INTO playlists (id, name, server_url, username, created_at)
                 VALUES (?, ?, ?, ?, ?)",
            )
            .bind(playlist_id)
            .bind("Test")
            .bind("https://example.com")
            .bind("user")
            .bind("2026-01-01")
            .execute(&pool)
            .await
            .unwrap();
        }

        pool
    }

    fn snapshot(
        playlist_id: &str,
        media_type: PlaybackMediaType,
        media_id: i64,
        status: PlaybackStatus,
    ) -> PlaybackSnapshot {
        PlaybackSnapshot {
            status,
            media: Some(PlaybackMedia {
                playlist_id: playlist_id.into(),
                media_id,
                media_type,
                title: "Test media".into(),
            }),
            position: Some(42.0),
            duration: Some(120.0),
            ..PlaybackSnapshot::default()
        }
    }

    #[tokio::test]
    async fn records_real_playback_without_duplicates_and_isolates_playlists() {
        let pool = setup_database().await;
        let playing = snapshot(
            "playlist-1",
            PlaybackMediaType::Movie,
            10,
            PlaybackStatus::Playing,
        );

        record_playback(&pool, &playing, false).await.unwrap();

        let mut updated = playing.clone();
        updated.position = Some(84.0);
        record_playback(&pool, &updated, true).await.unwrap();

        let progress = get_progress(&pool, "playlist-1", PlaybackMediaType::Movie, 10)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(progress.position_seconds, Some(84.0));
        assert_eq!(progress.duration_seconds, Some(120.0));
        assert!(progress.completed);

        let count = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM playback_history WHERE playlist_id = 'playlist-1'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(count, 1);
        assert!(
            get_progress(&pool, "playlist-2", PlaybackMediaType::Movie, 10)
                .await
                .unwrap()
                .is_none()
        );
    }

    #[tokio::test]
    async fn ignores_failed_loads_and_invalid_progress_values() {
        let pool = setup_database().await;
        let mut failed = snapshot(
            "playlist-1",
            PlaybackMediaType::Movie,
            10,
            PlaybackStatus::Error,
        );
        failed.position = Some(f64::NAN);
        record_playback(&pool, &failed, false).await.unwrap();

        let count = sqlx::query_scalar::<_, i64>("SELECT COUNT(*) FROM playback_history")
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(count, 0);
    }

    #[tokio::test]
    async fn toggles_favorites_atomically_and_deletes_history_by_type() {
        let pool = setup_database().await;

        assert!(
            toggle_favorite(&pool, "playlist-1", PlaybackMediaType::Series, 20)
                .await
                .unwrap()
        );
        assert!(
            !toggle_favorite(&pool, "playlist-1", PlaybackMediaType::Series, 20)
                .await
                .unwrap()
        );
        assert!(
            toggle_favorite(&pool, "playlist-2", PlaybackMediaType::Series, 20)
                .await
                .unwrap()
        );

        record_playback(
            &pool,
            &snapshot(
                "playlist-1",
                PlaybackMediaType::Live,
                1,
                PlaybackStatus::Playing,
            ),
            false,
        )
        .await
        .unwrap();
        record_playback(
            &pool,
            &snapshot(
                "playlist-1",
                PlaybackMediaType::Movie,
                2,
                PlaybackStatus::Playing,
            ),
            false,
        )
        .await
        .unwrap();
        delete_history(&pool, "playlist-1", Some(PlaybackMediaType::Movie), None)
            .await
            .unwrap();

        assert!(
            get_progress(&pool, "playlist-1", PlaybackMediaType::Movie, 2)
                .await
                .unwrap()
                .is_none()
        );
        assert!(
            get_progress(&pool, "playlist-1", PlaybackMediaType::Live, 1)
                .await
                .unwrap()
                .is_some()
        );
        let favorite_count = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM favorites WHERE playlist_id = 'playlist-1'",
        )
        .fetch_one(&pool)
        .await
        .unwrap();
        assert_eq!(favorite_count, 0);
    }
}

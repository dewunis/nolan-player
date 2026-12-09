use sqlx::SqlitePool;

use crate::player::{
    models::{PlaybackMediaType, PlaybackRequest},
    state::PlaybackMedia,
};

pub(super) struct MediaRepository;

impl MediaRepository {
    pub async fn find(
        pool: &SqlitePool,
        request: &PlaybackRequest,
    ) -> Result<PlaybackMedia, String> {
        let sql = match request.media_type {
            PlaybackMediaType::Live => {
                "SELECT name
                 FROM channels
                 WHERE playlist_id = ?
                   AND stream_id = ?"
            }

            PlaybackMediaType::Movie => {
                "SELECT name
                 FROM movies
                 WHERE playlist_id = ?
                   AND stream_id = ?"
            }

            PlaybackMediaType::Series => {
                return Err("La lecture des épisodes n'est pas encore disponible.".into());
            }
        };

        let title = sqlx::query_scalar::<_, String>(sql)
            .bind(&request.playlist_id)
            .bind(request.media_id)
            .fetch_optional(pool)
            .await
            .map_err(|_| "Impossible de récupérer les informations du média.".to_string())?
            .ok_or_else(|| "Média introuvable.".to_string())?;

        Ok(PlaybackMedia {
            playlist_id: request.playlist_id.clone(),
            media_id: request.media_id,
            media_type: request.media_type,
            title,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    async fn database() -> SqlitePool {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();

        sqlx::migrate!("./migrations").run(&pool).await.unwrap();

        sqlx::query(
            "INSERT INTO playlists (
                id,
                name,
                server_url,
                username,
                created_at
            ) VALUES (?, ?, ?, ?, ?)",
        )
        .bind("playlist-1")
        .bind("Test playlist")
        .bind("https://example.com")
        .bind("demo")
        .bind("2026-12-09")
        .execute(&pool)
        .await
        .unwrap();

        sqlx::query(
            "INSERT INTO channels (
                playlist_id,
                stream_id,
                name
            ) VALUES (?, ?, ?)",
        )
        .bind("playlist-1")
        .bind(1250_i64)
        .bind("Example TV")
        .execute(&pool)
        .await
        .unwrap();

        pool
    }

    fn request(playlist_id: &str, media_id: i64) -> PlaybackRequest {
        PlaybackRequest {
            playlist_id: playlist_id.into(),
            media_id,
            media_type: PlaybackMediaType::Live,
            stream_format: None,
        }
    }

    #[tokio::test]
    async fn find_channel_metadata() {
        let pool = database().await;

        let media = MediaRepository::find(&pool, &request("playlist-1", 1250))
            .await
            .unwrap();

        assert_eq!(media.title, "Example TV");
        assert_eq!(media.media_id, 1250);
    }

    #[tokio::test]
    async fn reject_missing_channel() {
        let pool = database().await;

        let result = MediaRepository::find(&pool, &request("playlist-1", 9999)).await;

        assert!(result.is_err());
    }

    #[tokio::test]
    async fn isolate_playlist_metadata() {
        let pool = database().await;

        let result = MediaRepository::find(&pool, &request("another-playlist", 1250)).await;

        assert!(result.is_err());
    }
}

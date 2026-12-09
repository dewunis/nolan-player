use sqlx::SqlitePool;

use crate::{
    iptv::series::episode_repository::EpisodeRepository,
    player::{
        models::{PlaybackMediaType, PlaybackRequest},
        state::PlaybackMedia,
    },
};

pub(super) struct MediaRepository;

impl MediaRepository {
    pub async fn find(
        pool: &SqlitePool,
        request: &PlaybackRequest,
    ) -> Result<PlaybackMedia, String> {
        let title = match request.media_type {
            PlaybackMediaType::Live => {
                Self::find_catalog_title(
                    pool,
                    request,
                    "SELECT name
                     FROM channels
                     WHERE playlist_id = ?
                       AND stream_id = ?",
                )
                .await?
            }

            PlaybackMediaType::Movie => {
                Self::find_catalog_title(
                    pool,
                    request,
                    "SELECT name
                     FROM movies
                     WHERE playlist_id = ?
                       AND stream_id = ?",
                )
                .await?
            }

            PlaybackMediaType::Series => Self::find_episode_title(pool, request).await?,
        };

        Ok(PlaybackMedia {
            playlist_id: request.playlist_id.clone(),
            media_id: request.media_id,
            media_type: request.media_type,
            title,
        })
    }

    async fn find_catalog_title(
        pool: &SqlitePool,
        request: &PlaybackRequest,
        sql: &str,
    ) -> Result<String, String> {
        sqlx::query_scalar::<_, String>(sql)
            .bind(&request.playlist_id)
            .bind(request.media_id)
            .fetch_optional(pool)
            .await
            .map_err(|_| "Impossible de récupérer les informations du média.".to_string())?
            .ok_or_else(|| "Média introuvable.".to_string())
    }

    async fn find_episode_title(
        pool: &SqlitePool,
        request: &PlaybackRequest,
    ) -> Result<String, String> {
        let episode = EpisodeRepository::find(pool, &request.playlist_id, request.media_id)
            .await
            .map_err(|_| "Impossible de récupérer les informations de l'épisode.".to_string())?
            .ok_or_else(|| "Épisode introuvable.".to_string())?;

        let label = match episode.episode_number {
            Some(number) => {
                format!("S{:02} E{:02}", episode.season_number, number,)
            }

            None => {
                format!("S{:02} · Épisode #{}", episode.season_number, episode.id,)
            }
        };

        Ok(format!(
            "{} — {} — {}",
            episode.series_title, label, episode.title,
        ))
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

        sqlx::query(
            "INSERT INTO series (
                playlist_id,
                series_id,
                name
            ) VALUES (?, ?, ?)",
        )
        .bind("playlist-1")
        .bind(100_i64)
        .bind("Example Series")
        .execute(&pool)
        .await
        .unwrap();

        sqlx::query(
            "INSERT INTO series_episodes (
                playlist_id,
                series_id,
                episode_id,
                season_number,
                episode_number,
                title,
                container_extension
            ) VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind("playlist-1")
        .bind(100_i64)
        .bind(1001_i64)
        .bind(1_i64)
        .bind(2_i64)
        .bind("Example Episode")
        .bind("mkv")
        .execute(&pool)
        .await
        .unwrap();

        pool
    }

    fn request(playlist_id: &str, media_id: i64, media_type: PlaybackMediaType) -> PlaybackRequest {
        PlaybackRequest {
            playlist_id: playlist_id.into(),
            media_id,
            media_type,
            stream_format: None,
        }
    }

    #[tokio::test]
    async fn find_channel_metadata() {
        let pool = database().await;

        let media =
            MediaRepository::find(&pool, &request("playlist-1", 1250, PlaybackMediaType::Live))
                .await
                .unwrap();

        assert_eq!(media.title, "Example TV");

        assert_eq!(media.media_id, 1250);
    }

    #[tokio::test]
    async fn reject_missing_channel() {
        let pool = database().await;

        let result =
            MediaRepository::find(&pool, &request("playlist-1", 9999, PlaybackMediaType::Live))
                .await;

        assert!(result.is_err());
    }

    #[tokio::test]
    async fn isolate_playlist_metadata() {
        let pool = database().await;

        let result = MediaRepository::find(
            &pool,
            &request("another-playlist", 1250, PlaybackMediaType::Live),
        )
        .await;

        assert!(result.is_err());
    }

    #[tokio::test]
    async fn find_episode_metadata() {
        let pool = database().await;

        let media = MediaRepository::find(
            &pool,
            &request("playlist-1", 1001, PlaybackMediaType::Series),
        )
        .await
        .unwrap();

        assert_eq!(media.media_id, 1001);

        assert_eq!(media.title, "Example Series — S01 E02 — Example Episode",);
    }

    #[tokio::test]
    async fn isolate_episode_playlist() {
        let pool = database().await;

        let result = MediaRepository::find(
            &pool,
            &request("another-playlist", 1001, PlaybackMediaType::Series),
        )
        .await;

        assert!(result.is_err());
    }
}

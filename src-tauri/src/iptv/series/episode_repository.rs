use sqlx::{FromRow, SqlitePool};

use super::models::SeriesDetails;

#[derive(Debug, Clone, FromRow)]
pub struct StoredEpisode {
    pub id: i64,

    pub series_id: i64,

    pub series_title: String,

    pub season_number: i64,

    pub episode_number: Option<i64>,

    pub title: String,

    pub container_extension: Option<String>,
}

pub struct EpisodeRepository;

impl EpisodeRepository {
    pub async fn replace_for_series(
        pool: &SqlitePool,
        playlist_id: &str,
        series: &SeriesDetails,
    ) -> Result<(), sqlx::Error> {
        if series.total_episodes == 0 {
            return Ok(());
        }

        let mut tx = pool.begin().await?;

        let exists = sqlx::query_scalar::<_, i64>(
            "SELECT 1
             FROM series
             WHERE playlist_id = ?
               AND series_id = ?",
        )
        .bind(playlist_id)
        .bind(series.id)
        .fetch_optional(&mut *tx)
        .await?;

        if exists.is_none() {
            return Err(sqlx::Error::RowNotFound);
        }

        for episode in series.seasons.iter().flat_map(|season| &season.episodes) {
            let belongs_to_other_series = sqlx::query_scalar::<_, i64>(
                "SELECT 1
                 FROM series_episodes
                 WHERE playlist_id = ?
                   AND episode_id = ?
                   AND series_id <> ?
                 LIMIT 1",
            )
            .bind(playlist_id)
            .bind(episode.id)
            .bind(series.id)
            .fetch_optional(&mut *tx)
            .await?;

            if belongs_to_other_series.is_some() {
                return Err(sqlx::Error::Protocol(
                    "Episode belongs to another series".to_string(),
                ));
            }
        }

        sqlx::query(
            "DELETE FROM series_episodes
             WHERE playlist_id = ?
               AND series_id = ?",
        )
        .bind(playlist_id)
        .bind(series.id)
        .execute(&mut *tx)
        .await?;

        for season in &series.seasons {
            for episode in &season.episodes {
                sqlx::query(
                    "INSERT INTO series_episodes (
                        playlist_id,
                        series_id,
                        episode_id,
                        season_number,
                        episode_number,
                        title,
                        image,
                        synopsis,
                        duration_seconds,
                        release_date,
                        rating,
                        container_extension
                    )
                    VALUES (
                        ?, ?, ?, ?, ?, ?,
                        ?, ?, ?, ?, ?, ?
                    )
                    ON CONFLICT (
                        playlist_id,
                        episode_id
                    )
                    DO UPDATE SET
                        series_id = excluded.series_id,
                        season_number = excluded.season_number,
                        episode_number = excluded.episode_number,
                        title = excluded.title,
                        image = excluded.image,
                        synopsis = excluded.synopsis,
                        duration_seconds = excluded.duration_seconds,
                        release_date = excluded.release_date,
                        rating = excluded.rating,
                        container_extension = excluded.container_extension,
                        updated_at = unixepoch()",
                )
                .bind(playlist_id)
                .bind(series.id)
                .bind(episode.id)
                .bind(i64::from(episode.season_number))
                .bind(episode.episode_number.map(i64::from))
                .bind(&episode.title)
                .bind(episode.image.as_deref())
                .bind(episode.synopsis.as_deref())
                .bind(
                    episode
                        .duration_seconds
                        .and_then(|value| i64::try_from(value).ok()),
                )
                .bind(episode.release_date.as_deref())
                .bind(episode.rating)
                .bind(episode.container_extension.as_deref())
                .execute(&mut *tx)
                .await?;
            }
        }

        tx.commit().await?;

        Ok(())
    }

    pub async fn find(
        pool: &SqlitePool,
        playlist_id: &str,
        episode_id: i64,
    ) -> Result<Option<StoredEpisode>, sqlx::Error> {
        sqlx::query_as::<_, StoredEpisode>(
            "SELECT
                e.episode_id AS id,
                e.series_id,
                s.name AS series_title,
                e.season_number,
                e.episode_number,
                e.title,
                e.container_extension
             FROM series_episodes AS e
             INNER JOIN series AS s
                ON s.playlist_id = e.playlist_id
               AND s.series_id = e.series_id
             WHERE e.playlist_id = ?
               AND e.episode_id = ?",
        )
        .bind(playlist_id)
        .bind(episode_id)
        .fetch_optional(pool)
        .await
    }
}

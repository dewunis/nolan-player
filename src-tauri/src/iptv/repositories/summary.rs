use sqlx::SqlitePool;

use crate::iptv::models::{IptvAccount, IptvStatistics, IptvSummary};

pub struct SummaryRepository;

impl SummaryRepository {
    pub async fn find(
        pool: &SqlitePool,
        playlist_id: &str,
    ) -> Result<Option<IptvSummary>, sqlx::Error> {
        let row = sqlx::query_as::<_, (String, Option<i64>, i64, i64, i64)>(
            "SELECT
                a.status,
                a.expires_at,

                (
                    SELECT COUNT(*)
                    FROM channels c
                    WHERE c.playlist_id = p.id
                ),

                (
                    SELECT COUNT(*)
                    FROM movies m
                    WHERE m.playlist_id = p.id
                ),

                (
                    SELECT COUNT(*)
                    FROM series s
                    WHERE s.playlist_id = p.id
                )

             FROM playlists p

             INNER JOIN accounts a
                ON a.playlist_id = p.id

             WHERE p.id = ?
               AND p.last_synced_at IS NOT NULL",
        )
        .bind(playlist_id)
        .fetch_optional(pool)
        .await?;

        Ok(row.map(
            |(status, expires_at, channels, movies, series)| IptvSummary {
                account: IptvAccount { status, expires_at },

                statistics: IptvStatistics {
                    channels: channels as usize,
                    movies: movies as usize,
                    series: series as usize,
                },
            },
        ))
    }
}

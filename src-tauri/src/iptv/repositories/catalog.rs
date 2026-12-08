use sqlx::SqlitePool;

use crate::iptv::models::{Catalog, CategoryType, IptvAccount};

use super::{
    AccountRepository, CategoryRepository, ChannelRepository, MovieRepository, SeriesRepository,
};

pub struct CatalogRepository;

impl CatalogRepository {
    pub async fn replace(
        pool: &SqlitePool,
        playlist_id: &str,
        account: &IptvAccount,
        catalog: &Catalog,
    ) -> Result<(), sqlx::Error> {
        let mut tx = pool.begin().await?;

        // Verify that the playlist exists
        let exists = sqlx::query_scalar::<_, i64>(
            "SELECT EXISTS(
                SELECT 1 FROM playlists WHERE id = ?
            )",
        )
        .bind(playlist_id)
        .fetch_one(&mut *tx)
        .await?;

        if exists == 0 {
            return Err(sqlx::Error::RowNotFound);
        }

        // Update account
        AccountRepository::upsert(&mut tx, playlist_id, account).await?;

        // Remove previous catalog
        ChannelRepository::delete_all(&mut tx, playlist_id).await?;

        MovieRepository::delete_all(&mut tx, playlist_id).await?;

        SeriesRepository::delete_all(&mut tx, playlist_id).await?;

        CategoryRepository::delete_all(&mut tx, playlist_id).await?;

        // Insert live categories
        CategoryRepository::insert_many(
            &mut tx,
            playlist_id,
            CategoryType::Live,
            &catalog.live_categories,
        )
        .await?;

        // Insert movie categories
        CategoryRepository::insert_many(
            &mut tx,
            playlist_id,
            CategoryType::Movie,
            &catalog.movie_categories,
        )
        .await?;

        // Insert series categories
        CategoryRepository::insert_many(
            &mut tx,
            playlist_id,
            CategoryType::Series,
            &catalog.series_categories,
        )
        .await?;

        // Insert channels
        ChannelRepository::insert_many(&mut tx, playlist_id, &catalog.channels).await?;

        // Insert movies
        MovieRepository::insert_many(&mut tx, playlist_id, &catalog.movies).await?;

        // Insert series
        SeriesRepository::insert_many(&mut tx, playlist_id, &catalog.series).await?;

        // Update synchronization timestamp
        sqlx::query(
            "UPDATE playlists
             SET last_synced_at = unixepoch()
             WHERE id = ?",
        )
        .bind(playlist_id)
        .execute(&mut *tx)
        .await?;

        // Commit all changes
        tx.commit().await?;

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::iptv::models::Channel;

    use serde_json::json;

    async fn setup_database() -> SqlitePool {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();

        sqlx::migrate!("./migrations").run(&pool).await.unwrap();

        for id in ["playlist-1", "playlist-2"] {
            sqlx::query(
                "INSERT INTO playlists (
                    id,
                    name,
                    server_url,
                    username,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?)",
            )
            .bind(id)
            .bind("Test Playlist")
            .bind("https://example.com")
            .bind("demo")
            .bind("2026-01-01T00:00:00Z")
            .execute(&pool)
            .await
            .unwrap();
        }

        pool
    }

    fn make_account() -> IptvAccount {
        IptvAccount {
            status: "Active".to_string(),
            expires_at: Some(1893456000),
        }
    }

    fn make_catalog(ids: &[i64]) -> Catalog {
        let channels = ids
            .iter()
            .map(|id| {
                serde_json::from_value::<Channel>(json!({
                    "stream_id": id,
                    "name": format!("Channel {}", id)
                }))
                .unwrap()
            })
            .collect();

        Catalog {
            live_categories: vec![],
            movie_categories: vec![],
            series_categories: vec![],
            channels,
            movies: vec![],
            series: vec![],
        }
    }

    async fn channel_count(pool: &SqlitePool, playlist_id: &str) -> i64 {
        sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*)
             FROM channels
             WHERE playlist_id = ?",
        )
        .bind(playlist_id)
        .fetch_one(pool)
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn save_catalog() {
        let pool = setup_database().await;

        CatalogRepository::replace(
            &pool,
            "playlist-1",
            &make_account(),
            &make_catalog(&[1, 2, 3]),
        )
        .await
        .unwrap();

        assert_eq!(channel_count(&pool, "playlist-1").await, 3);
    }

    #[tokio::test]
    async fn replace_existing_catalog() {
        let pool = setup_database().await;

        for ids in [vec![1, 2, 3], vec![4, 5]] {
            CatalogRepository::replace(&pool, "playlist-1", &make_account(), &make_catalog(&ids))
                .await
                .unwrap();
        }

        assert_eq!(channel_count(&pool, "playlist-1").await, 2);
    }

    #[tokio::test]
    async fn isolate_playlists() {
        let pool = setup_database().await;

        for id in ["playlist-1", "playlist-2"] {
            CatalogRepository::replace(&pool, id, &make_account(), &make_catalog(&[1, 2, 3]))
                .await
                .unwrap();
        }

        CatalogRepository::replace(&pool, "playlist-1", &make_account(), &make_catalog(&[4]))
            .await
            .unwrap();

        assert_eq!(channel_count(&pool, "playlist-1").await, 1);

        assert_eq!(channel_count(&pool, "playlist-2").await, 3);
    }

    #[tokio::test]
    async fn rollback_on_failure() {
        let pool = setup_database().await;

        CatalogRepository::replace(
            &pool,
            "playlist-1",
            &make_account(),
            &make_catalog(&[1, 2, 3]),
        )
        .await
        .unwrap();

        // Duplicate primary key forces an insertion error
        let result = CatalogRepository::replace(
            &pool,
            "playlist-1",
            &make_account(),
            &make_catalog(&[4, 4]),
        )
        .await;

        assert!(result.is_err());

        // Previous catalog must remain intact
        assert_eq!(channel_count(&pool, "playlist-1").await, 3);
    }
}

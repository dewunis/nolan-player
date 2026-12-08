use sqlx::SqlitePool;

use super::models::{CatalogCategory, CatalogItem, CatalogQuery, MediaType, PaginatedResult};

pub struct CatalogQueryRepository;

impl CatalogQueryRepository {
    pub async fn get_categories(
        pool: &SqlitePool,
        playlist_id: &str,
        media_type: MediaType,
    ) -> Result<Vec<CatalogCategory>, sqlx::Error> {
        sqlx::query_as::<_, CatalogCategory>(
            "SELECT
                category_id,
                name,
                parent_id
             FROM categories
             WHERE playlist_id = ?
               AND type = ?
             ORDER BY name COLLATE NOCASE, category_id",
        )
        .bind(playlist_id)
        .bind(media_type.as_str())
        .fetch_all(pool)
        .await
    }

    pub async fn get_items(
        pool: &SqlitePool,
        params: &CatalogQuery,
    ) -> Result<PaginatedResult<CatalogItem>, sqlx::Error> {
        let page = params.page.unwrap_or(1).max(1);

        let page_size = params.page_size.unwrap_or(50).clamp(1, 200);

        let offset = i64::from(page - 1) * i64::from(page_size);

        let category_id = params
            .category_id
            .as_deref()
            .filter(|value| !value.is_empty());

        let search = params
            .search
            .as_deref()
            .map(str::trim)
            .filter(|value| !value.is_empty());

        let (table, columns, id_column) = match params.media_type {
            MediaType::Live => (
                "channels",
                "stream_id AS id,
                     name,
                     stream_icon AS image,
                     category_id,
                     NULL AS rating,
                     NULL AS container_extension,
                     tv_archive,
                     tv_archive_duration",
                "stream_id",
            ),

            MediaType::Movie => (
                "movies",
                "stream_id AS id,
                     name,
                     stream_icon AS image,
                     category_id,
                     rating,
                     container_extension,
                     0 AS tv_archive,
                     0 AS tv_archive_duration",
                "stream_id",
            ),

            MediaType::Series => (
                "series",
                "series_id AS id,
                     name,
                     cover AS image,
                     category_id,
                     rating,
                     NULL AS container_extension,
                     0 AS tv_archive,
                     0 AS tv_archive_duration",
                "series_id",
            ),
        };

        let where_clause = "
            WHERE playlist_id = ?1
              AND (?2 IS NULL OR category_id = ?2)
              AND (
                  ?3 IS NULL
                  OR instr(lower(name), lower(?3)) > 0
              )
        ";

        let count_sql = format!(
            "SELECT COUNT(*)
             FROM {table}
             {where_clause}"
        );

        let items_sql = format!(
            "SELECT {columns}
             FROM {table}
             {where_clause}
             ORDER BY name COLLATE NOCASE, {id_column}
             LIMIT ?4 OFFSET ?5"
        );

        // Start a read transaction
        let mut tx = pool.begin().await?;

        // Count matching items
        let total = sqlx::query_scalar::<_, i64>(&count_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search)
            .fetch_one(&mut *tx)
            .await?;

        // Load paginated items
        let items = sqlx::query_as::<_, CatalogItem>(&items_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search)
            .bind(i64::from(page_size))
            .bind(offset)
            .fetch_all(&mut *tx)
            .await?;

        tx.commit().await?;

        // Calculate pagination metadata
        let loaded_count = items.len() as i64;

        let has_more = offset + loaded_count < total;

        let next_page = if has_more { page.checked_add(1) } else { None };

        Ok(PaginatedResult {
            items,
            total,
            page,
            page_size,
            has_more,
            next_page,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    async fn setup_database() -> SqlitePool {
        let pool = sqlx::sqlite::SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();

        sqlx::migrate!("./migrations").run(&pool).await.unwrap();

        // Create test playlists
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
            .bind("Demo")
            .bind("https://example.com")
            .bind("demo")
            .bind("2026-01-01")
            .execute(&pool)
            .await
            .unwrap();
        }

        // Insert channels into the first playlist
        for (id, name, category) in [
            (1, "Sports One", "sports"),
            (2, "Sports Two", "sports"),
            (3, "News One", "news"),
            (4, "News Two", "news"),
            (5, "Music One", "music"),
        ] {
            sqlx::query(
                "INSERT INTO channels (
                    playlist_id,
                    stream_id,
                    name,
                    category_id
                )
                VALUES (?, ?, ?, ?)",
            )
            .bind("playlist-1")
            .bind(id)
            .bind(name)
            .bind(category)
            .execute(&pool)
            .await
            .unwrap();
        }

        // Insert a channel into the second playlist
        sqlx::query(
            "INSERT INTO channels (
                playlist_id,
                stream_id,
                name
            )
            VALUES (?, ?, ?)",
        )
        .bind("playlist-2")
        .bind(1_i64)
        .bind("Other Playlist Channel")
        .execute(&pool)
        .await
        .unwrap();

        pool
    }

    fn default_query() -> CatalogQuery {
        CatalogQuery {
            playlist_id: "playlist-1".into(),
            media_type: MediaType::Live,
            category_id: None,
            search: None,
            page: Some(1),
            page_size: Some(50),
        }
    }

    #[tokio::test]
    async fn list_catalog_items() {
        let pool = setup_database().await;

        let result = CatalogQueryRepository::get_items(&pool, &default_query())
            .await
            .unwrap();

        assert_eq!(result.total, 5);
        assert_eq!(result.items.len(), 5);
        assert!(!result.has_more);
    }

    #[tokio::test]
    async fn paginate_catalog() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.page_size = Some(2);

        let first = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(first.items.len(), 2);
        assert_eq!(first.total, 5);
        assert_eq!(first.next_page, Some(2));
        assert!(first.has_more);

        query.page = Some(3);

        let last = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(last.items.len(), 1);
        assert!(!last.has_more);
        assert_eq!(last.next_page, None);
    }

    #[tokio::test]
    async fn filter_by_category() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.category_id = Some("sports".into());

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(result.total, 2);

        assert!(
            result
                .items
                .iter()
                .all(|item| { item.category_id.as_deref() == Some("sports") })
        );
    }

    #[tokio::test]
    async fn search_by_name() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.search = Some("SPORTS".into());

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(result.total, 2);
    }

    #[tokio::test]
    async fn isolate_playlist_results() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.playlist_id = "playlist-2".into();

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(result.total, 1);

        assert_eq!(result.items[0].name, "Other Playlist Channel");
    }

    #[tokio::test]
    async fn limit_page_size() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.page_size = Some(10000);

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(result.page_size, 200);
    }

    #[tokio::test]
    async fn return_empty_search_results() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.search = Some("unknown".into());

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(result.total, 0);
        assert!(result.items.is_empty());
        assert!(!result.has_more);
        assert_eq!(result.next_page, None);
    }
}

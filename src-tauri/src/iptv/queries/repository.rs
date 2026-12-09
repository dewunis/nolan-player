use sqlx::SqlitePool;

use super::{
    models::{
        CatalogCategory, CatalogItem, CatalogQuery, CatalogSpecialCategory, MediaType,
        PaginatedResult,
    },
    sorting::resolve_order_by,
};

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
        if !matches!(params.special, CatalogSpecialCategory::None) {
            return Self::get_special_items(pool, params).await;
        }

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

        let (table, columns) = match params.media_type {
            MediaType::Live => (
                "channels",
                "stream_id AS id,
                 name,
                 stream_icon AS image,
                 category_id,
                 NULL AS rating,
                 NULL AS container_extension,
                 tv_archive,
                 tv_archive_duration,
                 NULL AS position_seconds,
                 NULL AS duration_seconds,
                 0 AS completed,
                 NULL AS last_played_at,
                 NULL AS favorite_created_at",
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
                 0 AS tv_archive_duration,
                 NULL AS position_seconds,
                 NULL AS duration_seconds,
                 0 AS completed,
                 NULL AS last_played_at,
                 NULL AS favorite_created_at",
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
                 0 AS tv_archive_duration,
                 NULL AS position_seconds,
                 NULL AS duration_seconds,
                 0 AS completed,
                 NULL AS last_played_at,
                 NULL AS favorite_created_at",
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

        let order_by = resolve_order_by(params.media_type, params.sort);

        let count_sql = format!(
            "SELECT COUNT(*)
             FROM {table}
             {where_clause}"
        );

        let items_sql = format!(
            "SELECT {columns}
             FROM {table}
             {where_clause}
             ORDER BY {order_by}
             LIMIT ?4 OFFSET ?5"
        );

        // Keep count and items in the same read transaction.
        let mut tx = pool.begin().await?;

        let total = sqlx::query_scalar::<_, i64>(&count_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search)
            .fetch_one(&mut *tx)
            .await?;

        let items = sqlx::query_as::<_, CatalogItem>(&items_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search)
            .bind(i64::from(page_size))
            .bind(offset)
            .fetch_all(&mut *tx)
            .await?;

        tx.commit().await?;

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

    async fn get_special_items(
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
        let (table, id_column, image_column, rating_select, extension_select) =
            match params.media_type {
                MediaType::Live => (
                    "channels",
                    "stream_id",
                    "stream_icon",
                    "NULL AS rating",
                    "NULL AS container_extension",
                ),
                MediaType::Movie => (
                    "movies",
                    "stream_id",
                    "stream_icon",
                    "movies.rating AS rating",
                    "movies.container_extension AS container_extension",
                ),
                MediaType::Series => (
                    "series",
                    "series_id",
                    "cover",
                    "series.rating AS rating",
                    "NULL AS container_extension",
                ),
            };
        let progress = match params.media_type {
            MediaType::Series => format!(
                "(SELECT position_seconds FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = 'series' AND hp.parent_series_id = {table}.{id_column} ORDER BY hp.last_played_at DESC LIMIT 1) AS position_seconds,
                 (SELECT duration_seconds FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = 'series' AND hp.parent_series_id = {table}.{id_column} ORDER BY hp.last_played_at DESC LIMIT 1) AS duration_seconds,
                 COALESCE((SELECT completed FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = 'series' AND hp.parent_series_id = {table}.{id_column} ORDER BY hp.last_played_at DESC LIMIT 1), 0) AS completed,
                 (SELECT last_played_at FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = 'series' AND hp.parent_series_id = {table}.{id_column} ORDER BY hp.last_played_at DESC LIMIT 1) AS last_played_at"
            ),
            _ => format!(
                "(SELECT position_seconds FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = '{media_type}' AND hp.media_id = {table}.{id_column}) AS position_seconds,
                 (SELECT duration_seconds FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = '{media_type}' AND hp.media_id = {table}.{id_column}) AS duration_seconds,
                 COALESCE((SELECT completed FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = '{media_type}' AND hp.media_id = {table}.{id_column}), 0) AS completed,
                 (SELECT last_played_at FROM playback_history hp WHERE hp.playlist_id = {table}.playlist_id AND hp.media_type = '{media_type}' AND hp.media_id = {table}.{id_column}) AS last_played_at",
                media_type = params.media_type.as_str()
            ),
        };
        let activity_condition = match params.special {
            CatalogSpecialCategory::Recent => match params.media_type {
                MediaType::Series => format!(
                    "EXISTS (SELECT 1 FROM playback_history h WHERE h.playlist_id = {table}.playlist_id AND h.media_type = 'series' AND h.parent_series_id = {table}.{id_column})"
                ),
                _ => format!(
                    "EXISTS (SELECT 1 FROM playback_history h WHERE h.playlist_id = {table}.playlist_id AND h.media_type = '{media_type}' AND h.media_id = {table}.{id_column})",
                    media_type = params.media_type.as_str()
                ),
            },
            CatalogSpecialCategory::Favorites => format!(
                "EXISTS (SELECT 1 FROM favorites f WHERE f.playlist_id = {table}.playlist_id AND f.media_type = '{media_type}' AND f.media_id = {table}.{id_column})",
                media_type = params.media_type.as_str()
            ),
            CatalogSpecialCategory::None => unreachable!(),
        };
        let order_by = match params.special {
            CatalogSpecialCategory::Recent if params.media_type == MediaType::Series => format!(
                "(SELECT MAX(last_played_at) FROM playback_history h WHERE h.playlist_id = {table}.playlist_id AND h.media_type = 'series' AND h.parent_series_id = {table}.{id_column}) DESC, name COLLATE NOCASE ASC, {id_column} ASC"
            ),
            CatalogSpecialCategory::Recent => format!(
                "(SELECT last_played_at FROM playback_history h WHERE h.playlist_id = {table}.playlist_id AND h.media_type = '{media_type}' AND h.media_id = {table}.{id_column}) DESC, name COLLATE NOCASE ASC, {id_column} ASC",
                media_type = params.media_type.as_str()
            ),
            CatalogSpecialCategory::Favorites => format!(
                "(SELECT created_at FROM favorites f WHERE f.playlist_id = {table}.playlist_id AND f.media_type = '{media_type}' AND f.media_id = {table}.{id_column}) DESC, name COLLATE NOCASE ASC, {id_column} ASC",
                media_type = params.media_type.as_str()
            ),
            CatalogSpecialCategory::None => unreachable!(),
        };
        let base = format!(
            "FROM {table} WHERE {table}.playlist_id = ?1 AND (?2 IS NULL OR category_id = ?2) AND (?3 IS NULL OR instr(lower(name), lower(?3)) > 0) AND {activity_condition}"
        );
        let count_sql = format!("SELECT COUNT(*) {base}");
        let items_sql = format!(
            "SELECT {table}.{id_column} AS id, {table}.name, {table}.{image_column} AS image, {table}.category_id, {rating_select}, {extension_select}, 0 AS tv_archive, 0 AS tv_archive_duration, {progress}, NULL AS favorite_created_at {base} ORDER BY {order_by} LIMIT ?4 OFFSET ?5"
        );
        let mut tx = pool.begin().await?;
        let count = sqlx::query_scalar::<_, i64>(&count_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search);
        let items = sqlx::query_as::<_, CatalogItem>(&items_sql)
            .bind(&params.playlist_id)
            .bind(category_id)
            .bind(search);
        let total = count.fetch_one(&mut *tx).await?;
        let items = items
            .bind(i64::from(page_size))
            .bind(offset)
            .fetch_all(&mut *tx)
            .await?;
        tx.commit().await?;
        let loaded_count = items.len() as i64;
        let has_more = offset + loaded_count < total;
        Ok(PaginatedResult {
            items,
            total,
            page,
            page_size,
            has_more,
            next_page: has_more.then(|| page + 1),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::iptv::queries::models::{CatalogSortOrder, CatalogSpecialCategory};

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
            .bind("Demo")
            .bind("https://example.com")
            .bind("demo")
            .bind("2026-01-01")
            .execute(&pool)
            .await
            .unwrap();
        }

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
            sort: CatalogSortOrder::default(),
            special: CatalogSpecialCategory::None,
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

    #[tokio::test]
    async fn special_categories_filter_available_media() {
        let pool = setup_database().await;

        sqlx::query(
            "INSERT INTO movies (playlist_id, stream_id, name, container_extension)
             VALUES ('playlist-1', 50, 'Movie One', 'mp4')",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO series (playlist_id, series_id, name)
             VALUES ('playlist-1', 60, 'Series One')",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO playback_history
             (playlist_id, media_type, media_id, parent_series_id, first_played_at, last_played_at)
             VALUES ('playlist-1', 'live', 1, NULL, 1, 3),
                    ('playlist-1', 'movie', 50, NULL, 1, 2),
                    ('playlist-1', 'series', 600, 60, 1, 1)",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO favorites (playlist_id, media_type, media_id)
             VALUES ('playlist-1', 'movie', 50), ('playlist-1', 'series', 60)",
        )
        .execute(&pool)
        .await
        .unwrap();

        let mut live_query = default_query();
        live_query.special = CatalogSpecialCategory::Recent;
        let recent_live = CatalogQueryRepository::get_items(&pool, &live_query)
            .await
            .unwrap();
        assert_eq!(recent_live.total, 1);
        assert_eq!(recent_live.items[0].id, 1);

        let mut movie_query = default_query();
        movie_query.media_type = MediaType::Movie;
        movie_query.special = CatalogSpecialCategory::Favorites;
        let favorite_movies = CatalogQueryRepository::get_items(&pool, &movie_query)
            .await
            .unwrap();
        assert_eq!(favorite_movies.total, 1);
        assert_eq!(favorite_movies.items[0].id, 50);
        assert_eq!(
            favorite_movies.items[0].container_extension.as_deref(),
            Some("mp4")
        );

        let mut series_query = default_query();
        series_query.media_type = MediaType::Series;
        series_query.special = CatalogSpecialCategory::Favorites;
        let favorite_series = CatalogQueryRepository::get_items(&pool, &series_query)
            .await
            .unwrap();
        assert_eq!(favorite_series.total, 1);
        assert_eq!(favorite_series.items[0].id, 60);
    }

    #[tokio::test]
    async fn sort_by_name_ascending() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.sort = CatalogSortOrder::NameAsc;

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        let names: Vec<&str> = result.items.iter().map(|item| item.name.as_str()).collect();

        assert_eq!(
            names,
            vec![
                "Music One",
                "News One",
                "News Two",
                "Sports One",
                "Sports Two",
            ]
        );
    }

    #[tokio::test]
    async fn sort_by_name_descending() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.sort = CatalogSortOrder::NameDesc;

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        let names: Vec<&str> = result.items.iter().map(|item| item.name.as_str()).collect();

        assert_eq!(
            names,
            vec![
                "Sports Two",
                "Sports One",
                "News Two",
                "News One",
                "Music One",
            ]
        );
    }

    #[tokio::test]
    async fn sort_by_id() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.sort = CatalogSortOrder::IdAsc;

        let result = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        let ids: Vec<i64> = result.items.iter().map(|item| item.id).collect();

        assert_eq!(ids, vec![1, 2, 3, 4, 5]);
    }

    #[tokio::test]
    async fn apply_sort_before_pagination() {
        let pool = setup_database().await;

        let mut query = default_query();

        query.sort = CatalogSortOrder::NameDesc;

        query.page_size = Some(2);

        let first = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(first.items[0].name, "Sports Two");

        assert_eq!(first.items[1].name, "Sports One");

        query.page = Some(2);

        let second = CatalogQueryRepository::get_items(&pool, &query)
            .await
            .unwrap();

        assert_eq!(second.items[0].name, "News Two");

        assert_eq!(second.items[1].name, "News One");
    }
}

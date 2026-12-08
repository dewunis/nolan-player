use sqlx::SqlitePool;
use tauri::State;

use super::{
    models::{CatalogCategory, CatalogItem, CatalogQuery, MediaType, PaginatedResult},
    repository::CatalogQueryRepository,
};

#[tauri::command]
pub async fn get_categories(
    pool: State<'_, SqlitePool>,
    playlist_id: String,
    media_type: MediaType,
) -> Result<Vec<CatalogCategory>, String> {
    CatalogQueryRepository::get_categories(pool.inner(), &playlist_id, media_type)
        .await
        .map_err(|error| {
            eprintln!("[Catalog] Categories query failed: {error}");

            "Impossible de récupérer les catégories.".to_string()
        })
}

#[tauri::command]
pub async fn get_catalog_items(
    pool: State<'_, SqlitePool>,
    params: CatalogQuery,
) -> Result<PaginatedResult<CatalogItem>, String> {
    CatalogQueryRepository::get_items(pool.inner(), &params)
        .await
        .map_err(|error| {
            eprintln!("[Catalog] Items query failed: {error}");

            "Impossible de récupérer le catalogue.".to_string()
        })
}

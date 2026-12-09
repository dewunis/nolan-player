use sqlx::SqlitePool;
use tauri::State;

use super::{
    models::{SeriesDetails, SeriesDetailsRequest},
    repository::SeriesDetailsRepository,
};

#[tauri::command]
pub async fn get_series_details(
    pool: State<'_, SqlitePool>,
    request: SeriesDetailsRequest,
) -> Result<SeriesDetails, String> {
    SeriesDetailsRepository::get_details(pool.inner(), &request).await
}

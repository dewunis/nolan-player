use sqlx::SqlitePool;

use tauri::State;

use super::{
    models::{MovieDetails, MovieDetailsRequest},
    repository::MovieDetailsRepository,
};

#[tauri::command]
pub async fn get_movie_details(
    pool: State<'_, SqlitePool>,
    request: MovieDetailsRequest,
) -> Result<MovieDetails, String> {
    MovieDetailsRepository::get_details(pool.inner(), &request).await
}

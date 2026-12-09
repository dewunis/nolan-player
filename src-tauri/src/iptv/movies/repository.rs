use sqlx::SqlitePool;

use crate::{credentials, iptv::client::XtreamClient};

use super::{
    mapper::map_movie_details,
    models::{LocalMovie, MovieDetails, MovieDetailsRequest, PlaylistConnection},
};

pub struct MovieDetailsRepository;

impl MovieDetailsRepository {
    pub async fn get_details(
        pool: &SqlitePool,
        request: &MovieDetailsRequest,
    ) -> Result<MovieDetails, String> {
        if request.playlist_id.trim().is_empty() {
            return Err("Aucune playlist sélectionnée.".into());
        }

        if request.movie_id <= 0 {
            return Err("Identifiant de film invalide.".into());
        }

        let mut tx = pool
            .begin()
            .await
            .map_err(|_| "Impossible d'accéder au catalogue.".to_string())?;

        let local_movie = sqlx::query_as::<_, LocalMovie>(
            "SELECT
                    stream_id AS id,
                    name,
                    stream_icon AS image,
                    rating,
                    container_extension,
                    category_id
                 FROM movies
                 WHERE playlist_id = ?
                   AND stream_id = ?",
        )
        .bind(&request.playlist_id)
        .bind(request.movie_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|error| {
            eprintln!("[Movies] Catalog query failed: {error}");

            "Impossible de récupérer le film.".to_string()
        })?
        .ok_or_else(|| "Film introuvable dans cette playlist.".to_string())?;

        let connection = sqlx::query_as::<_, PlaylistConnection>(
            "SELECT
                    server_url,
                    username
                 FROM playlists
                 WHERE id = ?",
        )
        .bind(&request.playlist_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|error| {
            eprintln!("[Movies] Playlist query failed: {error}");

            "Impossible de récupérer la playlist.".to_string()
        })?
        .ok_or_else(|| "Playlist introuvable.".to_string())?;

        tx.commit()
            .await
            .map_err(|_| "Impossible de terminer la lecture du catalogue.".to_string())?;

        let credential_key = format!("playlist:{}", request.playlist_id);

        let password = tauri::async_runtime::spawn_blocking(move || {
            credentials::get_credential(credential_key)
        })
        .await
        .map_err(|_| "Impossible d'accéder aux identifiants IPTV.".to_string())?
        .map_err(|_| "Impossible de récupérer le mot de passe IPTV.".to_string())?
        .ok_or_else(|| "Mot de passe IPTV introuvable.".to_string())?;

        let client = XtreamClient::new(&connection.server_url, connection.username, password)?;

        let movie_id = request.movie_id.to_string();

        let response = client
            .request_with_params(Some("get_vod_info"), &[("vod_id", movie_id.as_str())])
            .await?;

        if !response.is_object() {
            return Err("Le serveur IPTV a retourné des informations de film invalides.".into());
        }

        let has_movie_data = response
            .get("movie_data")
            .and_then(|value| value.as_object())
            .is_some_and(|data| !data.is_empty());

        let has_movie_info = response
            .get("info")
            .and_then(|value| value.as_object())
            .is_some_and(|data| !data.is_empty());

        if !has_movie_data && !has_movie_info {
            return Err("Les informations détaillées de ce film sont indisponibles.".into());
        }

        Ok(map_movie_details(local_movie, &response))
    }
}

use sqlx::SqlitePool;

use crate::{credentials, iptv::client::XtreamClient};

use super::{
    episode_repository::EpisodeRepository,
    mapper::map_series_details,
    models::{LocalSeries, PlaylistConnection, SeriesDetails, SeriesDetailsRequest},
};

pub struct SeriesDetailsRepository;

impl SeriesDetailsRepository {
    pub async fn get_details(
        pool: &SqlitePool,
        request: &SeriesDetailsRequest,
    ) -> Result<SeriesDetails, String> {
        if request.playlist_id.trim().is_empty() {
            return Err("Aucune playlist sélectionnée.".into());
        }

        if request.series_id <= 0 {
            return Err("Identifiant de série invalide.".into());
        }

        let mut tx = pool
            .begin()
            .await
            .map_err(|_| "Impossible d'accéder au catalogue.".to_string())?;

        let local_series = sqlx::query_as::<_, LocalSeries>(
            "SELECT
                    series_id AS id,
                    name,
                    cover AS image,
                    rating,
                    category_id
                 FROM series
                 WHERE playlist_id = ?
                   AND series_id = ?",
        )
        .bind(&request.playlist_id)
        .bind(request.series_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|error| {
            eprintln!("[Series] Catalog query failed: {error}");

            "Impossible de récupérer la série.".to_string()
        })?
        .ok_or_else(|| "Série introuvable dans cette playlist.".to_string())?;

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
            eprintln!("[Series] Playlist query failed: {error}");

            "Impossible de récupérer la playlist.".to_string()
        })?
        .ok_or_else(|| "Playlist introuvable.".to_string())?;

        tx.commit()
            .await
            .map_err(|_| "Impossible de terminer la lecture du catalogue.".to_string())?;

        let credential_key = format!("playlist:{}", request.playlist_id,);

        let password = tauri::async_runtime::spawn_blocking(move || {
            credentials::get_credential(credential_key)
        })
        .await
        .map_err(|_| "Impossible d'accéder aux identifiants IPTV.".to_string())?
        .map_err(|_| "Impossible de récupérer le mot de passe IPTV.".to_string())?
        .ok_or_else(|| "Mot de passe IPTV introuvable.".to_string())?;

        let client = XtreamClient::new(&connection.server_url, connection.username, password)?;

        let series_id = request.series_id.to_string();

        let response = client
            .request_with_params(
                Some("get_series_info"),
                &[("series_id", series_id.as_str())],
            )
            .await?;

        if !response.is_object() {
            return Err("Le serveur IPTV a retourné une série invalide.".into());
        }

        let has_info = response
            .get("info")
            .and_then(|value| value.as_object())
            .is_some_and(|info| !info.is_empty());

        let has_episodes = response
            .get("episodes")
            .is_some_and(|value| value.is_object() || value.is_array());

        if !has_info && !has_episodes {
            return Err("Les informations de cette série sont indisponibles.".into());
        }

        let series = map_series_details(local_series, &response);

        EpisodeRepository::replace_for_series(pool, &request.playlist_id, &series)
            .await
            .map_err(|error| {
                eprintln!("[Series] Episode persistence failed: {error}");

                "Impossible d'enregistrer les épisodes.".to_string()
            })?;

        eprintln!(
            "[Series] Loaded {} episodes across {} seasons",
            series.total_episodes,
            series.seasons.len(),
        );

        Ok(series)
    }
}

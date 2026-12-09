use reqwest::Url;
use sqlx::SqlitePool;

use crate::{credentials::get_credential, playlists::repository::PlaylistRepository};

use super::models::{PlaybackMediaType, PlaybackRequest, StreamFormat};

pub struct StreamResolver;

impl StreamResolver {
    pub async fn resolve(pool: &SqlitePool, request: &PlaybackRequest) -> Result<Url, String> {
        if request.media_id <= 0 {
            return Err("Identifiant du média invalide.".into());
        }

        let playlist = PlaylistRepository::find_by_id(pool, &request.playlist_id)
            .await
            .map_err(|_| "Impossible de récupérer la playlist.".to_string())?
            .ok_or_else(|| "Liste de lecture introuvable.".to_string())?;

        let extension = Self::resolve_extension(pool, request).await?;

        let key = format!("playlist:{}", playlist.id);

        let password = tauri::async_runtime::spawn_blocking(move || get_credential(key))
            .await
            .map_err(|_| "Erreur du coffre sécurisé.".to_string())??
            .ok_or_else(|| "Mot de passe introuvable.".to_string())?;

        Self::build_url(
            &playlist.server_url,
            &playlist.username,
            &password,
            request.media_type,
            request.media_id,
            &extension,
        )
    }

    async fn resolve_extension(
        pool: &SqlitePool,
        request: &PlaybackRequest,
    ) -> Result<String, String> {
        match request.media_type {
            PlaybackMediaType::Live => {
                let exists = sqlx::query_scalar::<_, i64>(
                    "SELECT EXISTS(
                        SELECT 1
                        FROM channels
                        WHERE playlist_id = ?
                          AND stream_id = ?
                    )",
                )
                .bind(&request.playlist_id)
                .bind(request.media_id)
                .fetch_one(pool)
                .await
                .map_err(|_| "Impossible de vérifier la chaîne.".to_string())?;

                if exists == 0 {
                    return Err("Chaîne introuvable.".into());
                }

                Ok(request
                    .stream_format
                    .unwrap_or(StreamFormat::Ts)
                    .as_str()
                    .to_string())
            }

            PlaybackMediaType::Movie => {
                let extension = sqlx::query_scalar::<_, Option<String>>(
                    "SELECT container_extension
                         FROM movies
                         WHERE playlist_id = ?
                           AND stream_id = ?",
                )
                .bind(&request.playlist_id)
                .bind(request.media_id)
                .fetch_optional(pool)
                .await
                .map_err(|_| "Impossible de récupérer le film.".to_string())?
                .ok_or_else(|| "Film introuvable.".to_string())?;

                extension
                    .filter(|value| !value.trim().is_empty())
                    .ok_or_else(|| "Format du film indisponible.".to_string())
            }

            PlaybackMediaType::Series => {
                Err("La lecture des épisodes n'est pas encore disponible.".into())
            }
        }
    }

    fn build_url(
        server_url: &str,
        username: &str,
        password: &str,
        media_type: PlaybackMediaType,
        media_id: i64,
        extension: &str,
    ) -> Result<Url, String> {
        let mut url =
            Url::parse(server_url).map_err(|_| "Adresse du serveur IPTV invalide.".to_string())?;

        if !matches!(url.scheme(), "http" | "https")
            || url.host_str().is_none()
            || !url.username().is_empty()
            || url.password().is_some()
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return Err("Adresse du serveur IPTV invalide.".into());
        }

        let extension = extension
            .trim()
            .trim_start_matches('.')
            .to_ascii_lowercase();

        if extension.is_empty()
            || extension.len() > 10
            || !extension
                .chars()
                .all(|character| character.is_ascii_alphanumeric())
        {
            return Err("Format de média invalide.".into());
        }

        if username.is_empty()
            || password.is_empty()
            || matches!(username, "." | "..")
            || matches!(password, "." | "..")
            || media_id <= 0
        {
            return Err("Paramètres de lecture invalides.".into());
        }

        let filename = format!("{media_id}.{extension}");

        {
            let mut segments = url
                .path_segments_mut()
                .map_err(|_| "Adresse de streaming invalide.".to_string())?;

            segments
                .pop_if_empty()
                .push(media_type.as_str())
                .push(username)
                .push(password)
                .push(&filename);
        }

        Ok(url)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn build_live_ts_url() {
        let url = StreamResolver::build_url(
            "https://example.com",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            1250,
            "ts",
        )
        .unwrap();

        assert_eq!(url.as_str(), "https://example.com/live/demo/secret/1250.ts");
    }

    #[test]
    fn build_live_hls_url() {
        let url = StreamResolver::build_url(
            "https://example.com",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            1250,
            "m3u8",
        )
        .unwrap();

        assert_eq!(
            url.as_str(),
            "https://example.com/live/demo/secret/1250.m3u8"
        );
    }

    #[test]
    fn build_movie_url() {
        let url = StreamResolver::build_url(
            "https://example.com",
            "demo",
            "secret",
            PlaybackMediaType::Movie,
            500,
            "mp4",
        )
        .unwrap();

        assert_eq!(
            url.as_str(),
            "https://example.com/movie/demo/secret/500.mp4"
        );
    }

    #[test]
    fn preserve_server_port() {
        let url = StreamResolver::build_url(
            "http://example.com:8080",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            1250,
            "ts",
        )
        .unwrap();

        assert_eq!(
            url.as_str(),
            "http://example.com:8080/live/demo/secret/1250.ts"
        );
    }

    #[test]
    fn preserve_server_base_path() {
        let url = StreamResolver::build_url(
            "https://example.com/iptv/",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            1250,
            "ts",
        )
        .unwrap();

        assert_eq!(
            url.as_str(),
            "https://example.com/iptv/live/demo/secret/1250.ts"
        );
    }

    #[test]
    fn encode_credentials() {
        let url = StreamResolver::build_url(
            "https://example.com",
            "user name",
            "pass/word",
            PlaybackMediaType::Live,
            1250,
            "ts",
        )
        .unwrap();

        assert_eq!(
            url.as_str(),
            "https://example.com/live/user%20name/pass%2Fword/1250.ts"
        );
    }

    #[test]
    fn reject_invalid_server_scheme() {
        let result = StreamResolver::build_url(
            "file:///example",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            1250,
            "ts",
        );

        assert!(result.is_err());
    }

    #[test]
    fn reject_invalid_extension() {
        let result = StreamResolver::build_url(
            "https://example.com",
            "demo",
            "secret",
            PlaybackMediaType::Movie,
            1250,
            "../mp4",
        );

        assert!(result.is_err());
    }

    #[test]
    fn reject_invalid_media_id() {
        let result = StreamResolver::build_url(
            "https://example.com",
            "demo",
            "secret",
            PlaybackMediaType::Live,
            -1,
            "ts",
        );

        assert!(result.is_err());
    }
}

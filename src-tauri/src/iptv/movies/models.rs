use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MovieDetailsRequest {
    pub playlist_id: String,
    pub movie_id: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MovieDetails {
    pub id: i64,

    pub title: String,

    pub original_title: Option<String>,

    pub poster: Option<String>,

    pub backdrops: Vec<String>,

    pub synopsis: Option<String>,

    pub genres: Vec<String>,

    pub cast: Vec<crate::iptv::cast::CastMember>,

    pub director: Option<String>,

    pub country: Option<String>,

    pub release_date: Option<String>,

    pub year: Option<u32>,

    pub rating: Option<f64>,

    pub duration_seconds: Option<u64>,

    pub trailer_youtube_id: Option<String>,

    pub container_extension: Option<String>,

    pub category_id: Option<String>,
}

#[derive(Debug, Clone, FromRow)]
pub(super) struct LocalMovie {
    pub id: i64,

    pub name: String,

    pub image: Option<String>,

    pub rating: Option<f64>,

    pub container_extension: Option<String>,

    pub category_id: Option<String>,
}

#[derive(FromRow)]
pub(super) struct PlaylistConnection {
    pub server_url: String,

    pub username: String,
}

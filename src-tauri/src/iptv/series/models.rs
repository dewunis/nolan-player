use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SeriesDetailsRequest {
    pub playlist_id: String,
    pub series_id: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeriesEpisode {
    pub id: i64,
    pub series_id: i64,
    pub season_number: u32,
    pub episode_number: Option<u32>,
    pub title: String,
    pub image: Option<String>,
    pub synopsis: Option<String>,
    pub duration_seconds: Option<u64>,
    pub release_date: Option<String>,
    pub rating: Option<f64>,
    pub container_extension: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeriesSeason {
    pub number: u32,
    pub title: String,
    pub poster: Option<String>,
    pub synopsis: Option<String>,
    pub release_date: Option<String>,
    pub episodes: Vec<SeriesEpisode>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeriesDetails {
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
    pub trailer_youtube_id: Option<String>,
    pub category_id: Option<String>,
    pub seasons: Vec<SeriesSeason>,
    pub total_episodes: usize,
}

#[derive(Debug, Clone, FromRow)]
pub(super) struct LocalSeries {
    pub id: i64,
    pub name: String,
    pub image: Option<String>,
    pub rating: Option<f64>,
    pub category_id: Option<String>,
}

#[derive(FromRow)]
pub(super) struct PlaylistConnection {
    pub server_url: String,
    pub username: String,
}

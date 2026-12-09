use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum MediaType {
    Live,
    Movie,
    Series,
}

impl MediaType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Live => "live",
            Self::Movie => "movie",
            Self::Series => "series",
        }
    }
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum CatalogSortOrder {
    #[default]
    NameAsc,

    NameDesc,

    RatingDesc,

    IdAsc,
}

#[derive(Debug, Clone, Copy, Default, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum CatalogSpecialCategory {
    #[default]
    None,
    Recent,
    Favorites,
}

#[derive(Debug, Clone, Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub struct CatalogCategory {
    pub category_id: String,
    pub name: String,
    pub parent_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
#[serde(rename_all = "camelCase")]
pub struct CatalogItem {
    pub id: i64,
    pub name: String,
    pub image: Option<String>,
    pub category_id: Option<String>,
    pub rating: Option<f64>,
    pub container_extension: Option<String>,
    pub tv_archive: bool,
    pub tv_archive_duration: i64,
    pub position_seconds: Option<f64>,
    pub duration_seconds: Option<f64>,
    pub completed: bool,
    pub last_played_at: Option<i64>,
    pub favorite_created_at: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogQuery {
    pub playlist_id: String,

    pub media_type: MediaType,

    pub category_id: Option<String>,

    pub search: Option<String>,

    pub page: Option<u32>,

    pub page_size: Option<u32>,

    #[serde(default)]
    pub sort: CatalogSortOrder,

    #[serde(default)]
    pub special: CatalogSpecialCategory,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaginatedResult<T> {
    pub items: Vec<T>,
    pub total: i64,
    pub page: u32,
    pub page_size: u32,
    pub has_more: bool,
    pub next_page: Option<u32>,
}

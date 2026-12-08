use serde::{Deserialize, Serialize};

use crate::iptv::deserializers::{deserialize_optional_string, deserialize_string};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum CategoryType {
    Live,
    Movie,
    Series,
}

impl CategoryType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Live => "live",
            Self::Movie => "movie",
            Self::Series => "series",
        }
    }
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Category {
    #[serde(deserialize_with = "deserialize_string")]
    pub category_id: String,

    pub category_name: String,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub parent_id: Option<String>,
}

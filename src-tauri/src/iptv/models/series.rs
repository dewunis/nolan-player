use serde::{Deserialize, Serialize};

use crate::iptv::deserializers::{
    deserialize_i64, deserialize_optional_f64, deserialize_optional_i64,
    deserialize_optional_string,
};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Series {
    #[serde(deserialize_with = "deserialize_i64")]
    pub series_id: i64,

    pub name: String,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub cover: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub category_id: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub plot: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub cast: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub director: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub genre: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub release_date: Option<String>,

    #[serde(
        default,
        rename = "releaseDate",
        deserialize_with = "deserialize_optional_string"
    )]
    pub release_date_alternative: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_f64")]
    pub rating: Option<f64>,

    #[serde(default, deserialize_with = "deserialize_optional_i64")]
    pub last_modified: Option<i64>,
}

impl Series {
    pub fn resolved_release_date(&self) -> Option<&str> {
        self.release_date
            .as_deref()
            .or(self.release_date_alternative.as_deref())
    }
}

#[cfg(test)]
mod tests {
    use super::Series;
    use serde_json::json;

    #[test]
    fn deserialize_both_release_date_fields() {
        let data = json!({
            "series_id": 1250,
            "name": "Example Series",
            "release_date": "2024-01-15",
            "releaseDate": "2024-01-15"
        });

        let series: Series = serde_json::from_value(data).unwrap();

        assert_eq!(series.resolved_release_date(), Some("2024-01-15"));
    }

    #[test]
    fn deserialize_alternative_release_date() {
        let data = json!({
            "series_id": 1250,
            "name": "Example Series",
            "releaseDate": "2024-01-15"
        });

        let series: Series = serde_json::from_value(data).unwrap();

        assert_eq!(series.resolved_release_date(), Some("2024-01-15"));
    }

    #[test]
    fn deserialize_missing_release_date() {
        let data = json!({
            "series_id": 1250,
            "name": "Example Series"
        });

        let series: Series = serde_json::from_value(data).unwrap();

        assert_eq!(series.resolved_release_date(), None);
    }

    #[test]
    fn deserialize_empty_primary_release_date() {
        let data = json!({
            "series_id": 1250,
            "name": "Example Series",
            "release_date": "",
            "releaseDate": "2024-01-15"
        });

        let series: Series = serde_json::from_value(data).unwrap();

        assert_eq!(series.resolved_release_date(), Some("2024-01-15"));
    }

    #[test]
    fn prioritize_primary_release_date() {
        let data = json!({
            "series_id": 1250,
            "name": "Example Series",
            "release_date": "2024-01-15",
            "releaseDate": "2025-02-20"
        });

        let series: Series = serde_json::from_value(data).unwrap();

        assert_eq!(series.resolved_release_date(), Some("2024-01-15"));
    }
}

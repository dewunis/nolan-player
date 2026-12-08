use serde::{Deserialize, Serialize};

use crate::iptv::deserializers::{
    deserialize_i64, deserialize_optional_f64, deserialize_optional_i64,
    deserialize_optional_string,
};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Movie {
    #[serde(deserialize_with = "deserialize_i64")]
    pub stream_id: i64,

    pub name: String,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub stream_icon: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub category_id: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_f64")]
    pub rating: Option<f64>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub container_extension: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_i64")]
    pub added: Option<i64>,
}

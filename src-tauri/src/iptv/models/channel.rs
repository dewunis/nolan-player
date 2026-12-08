use serde::{Deserialize, Serialize};

use crate::iptv::deserializers::{
    deserialize_flag, deserialize_i64, deserialize_optional_i64, deserialize_optional_string,
};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct Channel {
    #[serde(deserialize_with = "deserialize_i64")]
    pub stream_id: i64,

    pub name: String,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub stream_icon: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub category_id: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_string")]
    pub epg_channel_id: Option<String>,

    #[serde(default, deserialize_with = "deserialize_optional_i64")]
    pub added: Option<i64>,

    #[serde(default, deserialize_with = "deserialize_flag")]
    pub tv_archive: bool,

    #[serde(default, deserialize_with = "deserialize_optional_i64")]
    pub tv_archive_duration: Option<i64>,
}

#[cfg(test)]
mod tests {
    use super::Channel;
    use serde_json::json;

    #[test]
    fn deserialize_numeric_stream_id() {
        let data = json!({
            "stream_id": 1250,
            "name": "Demo TV",
            "category_id": "42"
        });

        let channel: Channel = serde_json::from_value(data).unwrap();

        assert_eq!(channel.stream_id, 1250);
        assert_eq!(channel.name, "Demo TV");
    }

    #[test]
    fn deserialize_string_stream_id() {
        let data = json!({
            "stream_id": "1250",
            "name": "Demo TV",
            "category_id": 42,
            "tv_archive": "1"
        });

        let channel: Channel = serde_json::from_value(data).unwrap();

        assert_eq!(channel.stream_id, 1250);

        assert_eq!(channel.category_id.as_deref(), Some("42"));

        assert!(channel.tv_archive);
    }

    #[test]
    fn deserialize_missing_optional_fields() {
        let data = json!({
            "stream_id": 1250,
            "name": "Demo TV"
        });

        let channel: Channel = serde_json::from_value(data).unwrap();

        assert!(channel.stream_icon.is_none());
        assert!(channel.category_id.is_none());
        assert!(!channel.tv_archive);
    }

    #[test]
    fn reject_invalid_stream_id() {
        let data = json!({
            "stream_id": "invalid",
            "name": "Demo TV"
        });

        let result = serde_json::from_value::<Channel>(data);

        assert!(result.is_err());
    }
}

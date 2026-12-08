use serde::{Deserialize, Deserializer, de::Error};

use serde_json::Value;

pub fn deserialize_i64<'de, D>(deserializer: D) -> Result<i64, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    match value {
        Value::Number(number) => number
            .as_i64()
            .ok_or_else(|| D::Error::custom("Invalid integer")),

        Value::String(value) => value.trim().parse::<i64>().map_err(D::Error::custom),

        _ => Err(D::Error::custom("Expected integer or string")),
    }
}

pub fn deserialize_optional_i64<'de, D>(deserializer: D) -> Result<Option<i64>, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    match value {
        Value::Null => Ok(None),

        Value::Number(number) => Ok(number.as_i64()),

        Value::String(value) => Ok(value.trim().parse::<i64>().ok()),

        _ => Ok(None),
    }
}

pub fn deserialize_optional_f64<'de, D>(deserializer: D) -> Result<Option<f64>, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    let number = match value {
        Value::Number(number) => number.as_f64(),

        Value::String(value) => value.trim().parse::<f64>().ok(),

        _ => None,
    };

    Ok(number.filter(|value| value.is_finite()))
}

pub fn deserialize_string<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    match value {
        Value::String(value) => Ok(value),

        Value::Number(number) => Ok(number.to_string()),

        _ => Err(D::Error::custom("Expected string or number")),
    }
}

pub fn deserialize_optional_string<'de, D>(deserializer: D) -> Result<Option<String>, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    match value {
        Value::Null => Ok(None),

        Value::String(value) if value.trim().is_empty() => Ok(None),

        Value::String(value) => Ok(Some(value)),

        Value::Number(number) => Ok(Some(number.to_string())),

        _ => Ok(None),
    }
}

pub fn deserialize_flag<'de, D>(deserializer: D) -> Result<bool, D::Error>
where
    D: Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;

    match value {
        Value::Bool(value) => Ok(value),

        Value::Number(number) => Ok(number.as_i64() == Some(1)),

        Value::String(value) => Ok(matches!(value.trim().to_lowercase().as_str(), "1" | "true")),

        _ => Ok(false),
    }
}

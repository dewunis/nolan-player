use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvAccount {
    pub status: String,
    pub expires_at: Option<i64>,
}

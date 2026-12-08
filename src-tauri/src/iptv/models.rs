use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvAccount {
    pub status: String,
    pub expires_at: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvStatistics {
    pub channels: usize,
    pub movies: usize,
    pub series: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvSummary {
    pub account: IptvAccount,
    pub statistics: IptvStatistics,
}

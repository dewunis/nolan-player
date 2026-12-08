use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvStatistics {
    pub channels: usize,
    pub movies: usize,
    pub series: usize,
}

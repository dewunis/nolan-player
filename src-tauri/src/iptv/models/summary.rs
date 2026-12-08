use serde::Serialize;

use super::{IptvAccount, IptvStatistics};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IptvSummary {
    pub account: IptvAccount,
    pub statistics: IptvStatistics,
}

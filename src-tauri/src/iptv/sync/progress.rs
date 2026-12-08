use serde::Serialize;

#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum SyncStage {
    Idle,
    Authenticating,
    Downloading,
    Persisting,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncProgress {
    pub playlist_id: String,
    pub stage: SyncStage,
    pub progress: u8,
    pub message: String,
}

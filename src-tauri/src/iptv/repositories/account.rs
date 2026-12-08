use sqlx::{Sqlite, Transaction};

use crate::iptv::models::IptvAccount;

pub struct AccountRepository;

impl AccountRepository {
    pub async fn upsert(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
        account: &IptvAccount,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO accounts (
                playlist_id,
                status,
                expires_at,
                updated_at
            )
            VALUES (?, ?, ?, unixepoch())
            ON CONFLICT(playlist_id) DO UPDATE SET
                status = excluded.status,
                expires_at = excluded.expires_at,
                updated_at = excluded.updated_at",
        )
        .bind(playlist_id)
        .bind(&account.status)
        .bind(account.expires_at)
        .execute(&mut **tx)
        .await?;

        Ok(())
    }
}

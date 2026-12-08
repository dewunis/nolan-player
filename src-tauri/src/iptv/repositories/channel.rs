use sqlx::{QueryBuilder, Sqlite, Transaction};

use crate::iptv::models::Channel;

use super::BATCH_SIZE;

pub struct ChannelRepository;

impl ChannelRepository {
    pub async fn delete_all(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "DELETE FROM channels
             WHERE playlist_id = ?",
        )
        .bind(playlist_id)
        .execute(&mut **tx)
        .await?;

        Ok(())
    }

    pub async fn insert_many(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
        channels: &[Channel],
    ) -> Result<(), sqlx::Error> {
        for chunk in channels.chunks(BATCH_SIZE) {
            let mut query = QueryBuilder::<Sqlite>::new(
                "INSERT INTO channels (
                    playlist_id,
                    stream_id,
                    name,
                    stream_icon,
                    category_id,
                    epg_channel_id,
                    added_at,
                    tv_archive,
                    tv_archive_duration
                ) ",
            );

            query.push_values(chunk, |mut row, channel| {
                row.push_bind(playlist_id)
                    .push_bind(channel.stream_id)
                    .push_bind(&channel.name)
                    .push_bind(channel.stream_icon.as_deref())
                    .push_bind(channel.category_id.as_deref())
                    .push_bind(channel.epg_channel_id.as_deref())
                    .push_bind(channel.added)
                    .push_bind(if channel.tv_archive { 1_i64 } else { 0_i64 })
                    .push_bind(channel.tv_archive_duration.unwrap_or(0));
            });

            query.build().persistent(false).execute(&mut **tx).await?;
        }

        Ok(())
    }
}

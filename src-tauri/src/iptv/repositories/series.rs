use sqlx::{QueryBuilder, Sqlite, Transaction};

use crate::iptv::models::Series;

use super::BATCH_SIZE;

pub struct SeriesRepository;

impl SeriesRepository {
    pub async fn delete_all(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "DELETE FROM series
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
        series: &[Series],
    ) -> Result<(), sqlx::Error> {
        for chunk in series.chunks(BATCH_SIZE) {
            let mut query = QueryBuilder::<Sqlite>::new(
                "INSERT INTO series (
                    playlist_id,
                    series_id,
                    name,
                    cover,
                    category_id,
                    plot,
                    cast,
                    director,
                    genre,
                    release_date,
                    rating,
                    last_modified
                ) ",
            );

            query.push_values(chunk, |mut row, item| {
                row.push_bind(playlist_id)
                    .push_bind(item.series_id)
                    .push_bind(&item.name)
                    .push_bind(item.cover.as_deref())
                    .push_bind(item.category_id.as_deref())
                    .push_bind(item.plot.as_deref())
                    .push_bind(item.cast.as_deref())
                    .push_bind(item.director.as_deref())
                    .push_bind(item.genre.as_deref())
                    .push_bind(item.resolved_release_date())
                    .push_bind(item.rating)
                    .push_bind(item.last_modified);
            });

            query.build().persistent(false).execute(&mut **tx).await?;
        }

        Ok(())
    }
}

use sqlx::{QueryBuilder, Sqlite, Transaction};

use crate::iptv::models::Movie;

use super::BATCH_SIZE;

pub struct MovieRepository;

impl MovieRepository {
    pub async fn delete_all(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "DELETE FROM movies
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
        movies: &[Movie],
    ) -> Result<(), sqlx::Error> {
        for chunk in movies.chunks(BATCH_SIZE) {
            let mut query = QueryBuilder::<Sqlite>::new(
                "INSERT INTO movies (
                    playlist_id,
                    stream_id,
                    name,
                    stream_icon,
                    category_id,
                    rating,
                    container_extension,
                    added_at
                ) ",
            );

            query.push_values(chunk, |mut row, movie| {
                row.push_bind(playlist_id)
                    .push_bind(movie.stream_id)
                    .push_bind(&movie.name)
                    .push_bind(movie.stream_icon.as_deref())
                    .push_bind(movie.category_id.as_deref())
                    .push_bind(movie.rating)
                    .push_bind(movie.container_extension.as_deref())
                    .push_bind(movie.added);
            });

            query.build().persistent(false).execute(&mut **tx).await?;
        }

        Ok(())
    }
}

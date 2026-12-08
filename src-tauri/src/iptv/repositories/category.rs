use sqlx::{QueryBuilder, Sqlite, Transaction};

use crate::iptv::models::{Category, CategoryType};

use super::BATCH_SIZE;

pub struct CategoryRepository;

impl CategoryRepository {
    pub async fn delete_all(
        tx: &mut Transaction<'_, Sqlite>,
        playlist_id: &str,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "DELETE FROM categories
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
        category_type: CategoryType,
        categories: &[Category],
    ) -> Result<(), sqlx::Error> {
        for chunk in categories.chunks(BATCH_SIZE) {
            let mut query = QueryBuilder::<Sqlite>::new(
                "INSERT INTO categories (
                    playlist_id,
                    category_id,
                    name,
                    type,
                    parent_id
                ) ",
            );

            query.push_values(chunk, |mut row, category| {
                row.push_bind(playlist_id)
                    .push_bind(&category.category_id)
                    .push_bind(&category.category_name)
                    .push_bind(category_type.as_str())
                    .push_bind(category.parent_id.as_deref());
            });

            query.build().persistent(false).execute(&mut **tx).await?;
        }

        Ok(())
    }
}

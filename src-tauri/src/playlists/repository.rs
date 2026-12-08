use sqlx::SqlitePool;

use super::models::Playlist;

pub struct PlaylistRepository;

impl PlaylistRepository {
    pub async fn find_all(pool: &SqlitePool) -> Result<Vec<Playlist>, sqlx::Error> {
        sqlx::query_as::<_, Playlist>(
            "SELECT *
             FROM playlists
             ORDER BY created_at ASC",
        )
        .fetch_all(pool)
        .await
    }

    pub async fn find_by_id(pool: &SqlitePool, id: &str) -> Result<Option<Playlist>, sqlx::Error> {
        sqlx::query_as::<_, Playlist>(
            "SELECT *
             FROM playlists
             WHERE id = ?",
        )
        .bind(id)
        .fetch_optional(pool)
        .await
    }

    pub async fn create(pool: &SqlitePool, playlist: &Playlist) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO playlists (
                id,
                name,
                server_url,
                username,
                created_at
            )
            VALUES (?, ?, ?, ?, ?)",
        )
        .bind(&playlist.id)
        .bind(&playlist.name)
        .bind(&playlist.server_url)
        .bind(&playlist.username)
        .bind(&playlist.created_at)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn delete(pool: &SqlitePool, id: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM playlists WHERE id = ?")
            .bind(id)
            .execute(pool)
            .await?;

        Ok(())
    }

    pub async fn import_existing(
        pool: &SqlitePool,
        playlists: &[Playlist],
    ) -> Result<(), sqlx::Error> {
        let mut transaction = pool.begin().await?;

        for playlist in playlists {
            sqlx::query(
                "INSERT INTO playlists (
                    id,
                    name,
                    server_url,
                    username,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(id) DO NOTHING",
            )
            .bind(&playlist.id)
            .bind(&playlist.name)
            .bind(&playlist.server_url)
            .bind(&playlist.username)
            .bind(&playlist.created_at)
            .execute(&mut *transaction)
            .await?;
        }

        transaction.commit().await?;

        Ok(())
    }
}

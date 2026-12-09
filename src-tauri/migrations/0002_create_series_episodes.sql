CREATE TABLE IF NOT EXISTS series_episodes (
    playlist_id TEXT NOT NULL,
    series_id INTEGER NOT NULL,
    episode_id INTEGER NOT NULL,
    season_number INTEGER NOT NULL,
    episode_number INTEGER,
    title TEXT NOT NULL,
    image TEXT,
    synopsis TEXT,
    duration_seconds INTEGER,
    release_date TEXT,
    rating REAL,
    container_extension TEXT,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (playlist_id, episode_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE,
    CHECK (series_id > 0),
    CHECK (episode_id > 0),
    CHECK (season_number >= 0),
    CHECK (
        episode_number IS NULL
        OR episode_number >= 0
    ),
    CHECK (
        duration_seconds IS NULL
        OR duration_seconds > 0
    )
);

CREATE INDEX IF NOT EXISTS idx_series_episodes_series ON series_episodes (
    playlist_id,
    series_id,
    season_number,
    episode_number,
    episode_id
);
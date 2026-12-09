CREATE TABLE IF NOT EXISTS playback_history (
    playlist_id TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('live', 'movie', 'series')),
    media_id INTEGER NOT NULL,
    parent_series_id INTEGER,
    first_played_at INTEGER NOT NULL,
    last_played_at INTEGER NOT NULL,
    position_seconds REAL,
    duration_seconds REAL,
    completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    PRIMARY KEY (playlist_id, media_type, media_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE,
    CHECK (media_id > 0),
    CHECK (position_seconds IS NULL OR position_seconds >= 0),
    CHECK (duration_seconds IS NULL OR duration_seconds > 0)
);

CREATE INDEX IF NOT EXISTS idx_playback_history_recent
    ON playback_history (playlist_id, media_type, last_played_at DESC);

CREATE INDEX IF NOT EXISTS idx_playback_history_series
    ON playback_history (playlist_id, parent_series_id, last_played_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
    playlist_id TEXT NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('live', 'movie', 'series')),
    media_id INTEGER NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (playlist_id, media_type, media_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE,
    CHECK (media_id > 0)
);

CREATE INDEX IF NOT EXISTS idx_favorites_playlist_type
    ON favorites (playlist_id, media_type, created_at DESC);

-- =========================================
-- PLAYLISTS
-- =========================================

CREATE TABLE playlists (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    server_url TEXT NOT NULL,
    username TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_synced_at INTEGER
);

-- =========================================
-- ACCOUNTS
-- =========================================

CREATE TABLE accounts (
    playlist_id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL,
    expires_at INTEGER,
    max_connections INTEGER,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE
);

-- =========================================
-- CATEGORIES
-- =========================================

CREATE TABLE categories (
    playlist_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (
        type IN ('live', 'movie', 'series')
    ),
    parent_id TEXT,
    PRIMARY KEY (
        playlist_id,
        type,
        category_id
    ),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE
);

-- =========================================
-- CHANNELS
-- =========================================

CREATE TABLE channels (
    playlist_id TEXT NOT NULL,
    stream_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    stream_icon TEXT,
    category_id TEXT,
    epg_channel_id TEXT,
    added_at INTEGER,
    tv_archive INTEGER NOT NULL DEFAULT 0,
    tv_archive_duration INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (playlist_id, stream_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE
);

-- =========================================
-- MOVIES
-- =========================================

CREATE TABLE movies (
    playlist_id TEXT NOT NULL,
    stream_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    stream_icon TEXT,
    category_id TEXT,
    rating REAL,
    container_extension TEXT,
    added_at INTEGER,
    PRIMARY KEY (playlist_id, stream_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE
);

-- =========================================
-- SERIES
-- =========================================

CREATE TABLE series (
    playlist_id TEXT NOT NULL,
    series_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    cover TEXT,
    category_id TEXT,
    plot TEXT,
    cast TEXT,
    director TEXT,
    genre TEXT,
    release_date TEXT,
    rating REAL,
    last_modified INTEGER,
    PRIMARY KEY (playlist_id, series_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists (id) ON DELETE CASCADE
);

-- =========================================
-- INDEXES
-- =========================================

CREATE INDEX idx_channels_category ON channels (playlist_id, category_id);

CREATE INDEX idx_channels_name ON channels (
    playlist_id,
    name COLLATE NOCASE
);

CREATE INDEX idx_movies_category ON movies (playlist_id, category_id);

CREATE INDEX idx_movies_name ON movies (
    playlist_id,
    name COLLATE NOCASE
);

CREATE INDEX idx_series_category ON series (playlist_id, category_id);

CREATE INDEX idx_series_name ON series (
    playlist_id,
    name COLLATE NOCASE
);
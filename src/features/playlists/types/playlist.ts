export type PlaylistType = "xtream";

export type Playlist = {
    id: string;
    name: string;
    type: PlaylistType;
    serverUrl: string;
    username: string;
    createdAt: string;
    lastSyncedAt?: number | null;
};

export type CreatePlaylistInput = {
    name: string;
    serverUrl: string;
    username: string;
    password: string;
};
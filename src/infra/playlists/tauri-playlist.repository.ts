import { invoke } from "@tauri-apps/api/core";

import type { Playlist } from "@/features/playlists/types/playlist";

type PlaylistRecord = Omit<Playlist, "type">;

const playlistRepository = {
  async findAll(): Promise<Playlist[]> {
    const records = await invoke<PlaylistRecord[]>("get_playlists");

    return records.map((record) => ({
      ...record,
      type: "xtream",
    }));
  },

  async findById(id: string): Promise<Playlist | null> {
    const record = await invoke<PlaylistRecord | null>("get_playlist", { id });

    if (!record) return null;

    return {
      ...record,
      type: "xtream",
    };
  },

  async create(playlist: Playlist): Promise<void> {
    await invoke("create_playlist", {
      playlist: {
        id: playlist.id,
        name: playlist.name,
        serverUrl: playlist.serverUrl,
        username: playlist.username,
        createdAt: playlist.createdAt,
        lastSyncedAt: null,
      },
    });
  },

  async remove(id: string): Promise<void> {
    await invoke("delete_playlist", { id });
  },

  async importExisting(playlists: Playlist[]): Promise<void> {
    await invoke("import_playlists", {
      playlists: playlists.map((playlist) => ({
        id: playlist.id,
        name: playlist.name,
        serverUrl: playlist.serverUrl,
        username: playlist.username,
        createdAt: playlist.createdAt,
        lastSyncedAt: null,
      })),
    });
  },
};

export { playlistRepository };

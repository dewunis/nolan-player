import { playlistRepository } from "@/infra/playlists/tauri-playlist.repository";

import type { Playlist } from "../types/playlist";

const MIGRATION_KEY = "nolan-playlists-sqlite-migrated";
const LEGACY_STORAGE_KEY = "nolan-player-playlists";

type LegacyPlaylistStorage = {
  state?: {
    playlists?: Playlist[];
    activePlaylistId?: string | null;
  };
};

async function migratePlaylists(): Promise<void> {
  if (localStorage.getItem(MIGRATION_KEY) === "true") {
    return;
  }

  const raw = localStorage.getItem(LEGACY_STORAGE_KEY);

  if (raw) {
    const data: LegacyPlaylistStorage = JSON.parse(raw);

    const playlists = data.state?.playlists ?? [];

    if (playlists.length > 0) {
      await playlistRepository.importExisting(playlists);
    }
  }

  localStorage.setItem(MIGRATION_KEY, "true");
}

export { migratePlaylists };

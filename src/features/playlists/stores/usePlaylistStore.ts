import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { Playlist, CreatePlaylistInput } from "../types/playlist";

import { playlistCredentialsService } from "../services/playlist-credentials.service";

type PlaylistStore = {
  playlists: Playlist[];
  activePlaylistId: string | null;

  addPlaylist: (input: CreatePlaylistInput) => Promise<void>;
  removePlaylist: (id: string) => Promise<void>;
  setActivePlaylist: (id: string) => void;
};

const usePlaylistStore = create<PlaylistStore>()(
  persist(
    (set, get) => ({
      playlists: [],
      activePlaylistId: null,

      addPlaylist: async (input) => {
        const id = crypto.randomUUID();

        const playlist: Playlist = {
          id,
          name: input.name,
          type: "xtream",
          serverUrl: input.serverUrl,
          username: input.username,
          createdAt: new Date().toISOString(),
        };

        await playlistCredentialsService.save(id, input.password);

        set((state) => ({
          playlists: [...state.playlists, playlist],
          activePlaylistId: state.activePlaylistId ?? id,
        }));
      },

      removePlaylist: async (id) => {
        await playlistCredentialsService.remove(id);

        set((state) => {
          const playlists = state.playlists.filter(
            (playlist) => playlist.id !== id,
          );

          return {
            playlists,
            activePlaylistId:
              state.activePlaylistId === id
                ? (playlists[0]?.id ?? null)
                : state.activePlaylistId,
          };
        });
      },

      setActivePlaylist: (id) => {
        const exists = get().playlists.some((playlist) => playlist.id === id);

        if (exists) {
          set({ activePlaylistId: id });
        }
      },
    }),

    {
      name: "nolan-player-playlists",

      storage: createJSONStorage(() => localStorage),

      version: 1,

      partialize: (state) => ({
        playlists: state.playlists,
        activePlaylistId: state.activePlaylistId,
      }),
    },
  ),
);

export { usePlaylistStore };

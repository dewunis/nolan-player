import { create } from "zustand";
import { playlistValidationService } from "../services/playlist-validation.service";
import { persist, createJSONStorage } from "zustand/middleware";
import { playlistRepository } from "@/infra/playlists/tauri-playlist.repository";
import { playlistCredentialsService } from "../services/playlist-credentials.service";
import { migratePlaylists } from "../services/playlist-migration.service";
import type { Playlist, CreatePlaylistInput } from "../types/playlist";

type PlaylistStore = {
  playlists: Playlist[];
  activePlaylistId: string | null;

  isInitialized: boolean;
  isInitializing: boolean;
  initializationError: string | null;

  initialize: () => Promise<void>;
  addPlaylist: (input: CreatePlaylistInput) => Promise<void>;
  removePlaylist: (id: string) => Promise<void>;
  setActivePlaylist: (id: string) => void;
};

function getLegacyActivePlaylistId(): string | null {
  try {
    const raw = localStorage.getItem("nolan-player-playlists");

    if (!raw) return null;

    return JSON.parse(raw).state?.activePlaylistId ?? null;
  } catch {
    return null;
  }
}

const usePlaylistStore = create<PlaylistStore>()(
  persist(
    (set, get) => ({
      playlists: [],
      activePlaylistId: null,

      isInitialized: false,
      isInitializing: false,
      initializationError: null,

      initialize: async () => {
        if (get().isInitialized || get().isInitializing) {
          return;
        }

        set({
          isInitializing: true,
          initializationError: null,
        });

        try {
          await migratePlaylists();

          const playlists = await playlistRepository.findAll();

          const preferredId =
            get().activePlaylistId ?? getLegacyActivePlaylistId();

          const activePlaylistExists = playlists.some(
            (playlist) => playlist.id === preferredId,
          );

          set({
            playlists,

            activePlaylistId: activePlaylistExists
              ? preferredId
              : (playlists[0]?.id ?? null),

            isInitialized: true,
          });
        } catch {
          set({
            initializationError: "Impossible de charger les listes de lecture.",
          });
        } finally {
          set({ isInitializing: false });
        }
      },

      addPlaylist: async (input) => {
        // 1. Validate IPTV credentials
        await playlistValidationService.validate(input);

        // 2. Create playlist metadata
        const id = crypto.randomUUID();

        const playlist: Playlist = {
          id,
          name: input.name,
          type: "xtream",
          serverUrl: input.serverUrl,
          username: input.username,
          createdAt: new Date().toISOString(),
          lastSyncedAt: null,
        };

        // 3. Save credentials in the secure storage
        await playlistCredentialsService.save(id, input.password);

        // 4. Save playlist in SQLite
        try {
          await playlistRepository.create(playlist);
        } catch (error) {
          try {
            await playlistCredentialsService.remove(id);
          } catch {
            console.error("[Playlists] Credential cleanup failed.");
          }

          throw error;
        }

        // 5. Update global state
        set((state) => ({
          playlists: [...state.playlists, playlist],

          activePlaylistId: state.activePlaylistId ?? id,
        }));
      },

      removePlaylist: async (id) => {
        await playlistRepository.remove(id);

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

        try {
          await playlistCredentialsService.remove(id);
        } catch {
          console.error("[Playlists] Credential cleanup failed.");
        }
      },

      setActivePlaylist: (id) => {
        const exists = get().playlists.some((playlist) => playlist.id === id);

        if (exists) {
          set({ activePlaylistId: id });
        }
      },
    }),

    {
      name: "nolan-player-playlist-preferences",

      storage: createJSONStorage(() => localStorage),

      version: 1,

      partialize: (state) => ({
        activePlaylistId: state.activePlaylistId,
      }),
    },
  ),
);

export { usePlaylistStore };

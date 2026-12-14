import { create } from "zustand";

import type { PlaybackSnapshot } from "@/core/player/types";

interface PlayerStore {
  snapshot: PlaybackSnapshot;

  commandError: string | null;

  connected: boolean;

  setSnapshot: (snapshot: PlaybackSnapshot) => void;

  setCommandError: (error: string | null) => void;

  setConnected: (connected: boolean) => void;
}

const initialSnapshot: PlaybackSnapshot = {
  initialized: false,

  status: "idle",

  media: null,

  paused: false,

  buffering: false,
  reconnecting: false,

  volume: null,

  muted: null,

  position: null,

  duration: null,

  seekable: null,

  speed: null,

  tracks: {
    audio: [],
    subtitles: [],
  },

  error: null,

  revision: 0,
};

export const usePlayerStore = create<PlayerStore>((set) => ({
  snapshot: initialSnapshot,

  commandError: null,

  connected: false,

  setSnapshot: (snapshot) =>
    set((state) => {
      if (snapshot.revision <= state.snapshot.revision) {
        return state;
      }

      const previous = state.snapshot;
      const sameMedia =
        previous.media?.playlistId === snapshot.media?.playlistId &&
        previous.media?.mediaId === snapshot.media?.mediaId &&
        previous.media?.mediaType === snapshot.media?.mediaType &&
        previous.media?.title === snapshot.media?.title;
      const sameError =
        previous.error?.code === snapshot.error?.code &&
        previous.error?.message === snapshot.error?.message;
      return {
        snapshot: {
          ...snapshot,
          media: sameMedia ? previous.media : snapshot.media,
          error: sameError ? previous.error : snapshot.error,
        },
      };
    }),

  setCommandError: (commandError) => set({ commandError }),

  setConnected: (connected) => set({ connected }),
}));

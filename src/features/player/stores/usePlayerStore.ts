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
      if (snapshot.revision < state.snapshot.revision) {
        return state;
      }

      return { snapshot };
    }),

  setCommandError: (commandError) => set({ commandError }),

  setConnected: (connected) => set({ connected }),
}));

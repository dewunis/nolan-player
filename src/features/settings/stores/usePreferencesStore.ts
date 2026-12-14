import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type TimeFormat = "24h" | "12h";
export type LiveStreamFormat = "ts" | "m3u8";

type PreferencesState = {
  timeFormat: TimeFormat;
  liveStreamFormat: LiveStreamFormat;
  setTimeFormat: (timeFormat: TimeFormat) => void;
  setLiveStreamFormat: (liveStreamFormat: LiveStreamFormat) => void;
};

function isTimeFormat(value: unknown): value is TimeFormat {
  return value === "24h" || value === "12h";
}

function isLiveStreamFormat(value: unknown): value is LiveStreamFormat {
  return value === "ts" || value === "m3u8";
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      timeFormat: "24h",
      liveStreamFormat: "ts",
      setTimeFormat: (timeFormat) => set({ timeFormat }),
      setLiveStreamFormat: (liveStreamFormat) => set({ liveStreamFormat }),
    }),
    {
      name: "nolan-player-preferences",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persisted) => {
        const value = persisted as Partial<PreferencesState>;

        return {
          timeFormat: isTimeFormat(value.timeFormat) ? value.timeFormat : "24h",
          liveStreamFormat: isLiveStreamFormat(value.liveStreamFormat)
            ? value.liveStreamFormat
            : "ts",
        };
      },
      merge: (persisted, current) => {
        const value = persisted as Partial<PreferencesState>;

        return {
          ...current,
          timeFormat: isTimeFormat(value.timeFormat)
            ? value.timeFormat
            : current.timeFormat,
          liveStreamFormat: isLiveStreamFormat(value.liveStreamFormat)
            ? value.liveStreamFormat
            : current.liveStreamFormat,
        };
      },
      partialize: (state) => ({
        timeFormat: state.timeFormat,
        liveStreamFormat: state.liveStreamFormat,
      }),
    },
  ),
);

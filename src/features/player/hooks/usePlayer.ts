import { useCallback } from "react";

import type { PlaybackRequest } from "@/core/player/types";

import { playerRepository } from "@/infra/player/tauri-player.repository";

import { usePlayerStore } from "../stores/usePlayerStore";

export function usePlayer() {
  const snapshot = usePlayerStore((state) => state.snapshot);

  const connected = usePlayerStore((state) => state.connected);

  const commandError = usePlayerStore((state) => state.commandError);

  const setCommandError = usePlayerStore((state) => state.setCommandError);

  const execute = useCallback(
    async (operation: () => Promise<void>): Promise<void> => {
      setCommandError(null);

      try {
        await operation();
      } catch (error) {
        setCommandError(
          error instanceof Error ? error.message : "Une erreur est survenue.",
        );

        throw error;
      }
    },
    [setCommandError],
  );

  const load = useCallback(
    (request: PlaybackRequest) => execute(() => playerRepository.load(request)),
    [execute],
  );

  const play = useCallback(
    () => execute(() => playerRepository.play()),
    [execute],
  );

  const pause = useCallback(
    () => execute(() => playerRepository.pause()),
    [execute],
  );

  const stop = useCallback(
    () => execute(() => playerRepository.stop()),
    [execute],
  );

  const togglePlay = useCallback(() => {
    const { snapshot } = usePlayerStore.getState();

    return snapshot.paused ? play() : pause();
  }, [play, pause]);

  const setVolume = useCallback(
    (volume: number) => execute(() => playerRepository.setVolume(volume)),
    [execute],
  );

  const setMute = useCallback(
    (muted: boolean) => execute(() => playerRepository.setMute(muted)),
    [execute],
  );

  const toggleMute = useCallback(() => {
    const { snapshot } = usePlayerStore.getState();

    return setMute(!(snapshot.muted ?? false));
  }, [setMute]);

  const shutdown = useCallback(
    () => execute(() => playerRepository.shutdown()),
    [execute],
  );

  const isLoading =
    snapshot.status === "loading" || snapshot.status === "ready";

  const isPlaying = snapshot.status === "playing";

  const isPaused = snapshot.status === "paused";

  const isBuffering = snapshot.status === "buffering";

  const isActive = isLoading || isPlaying || isPaused || isBuffering;

  const canControl = connected && snapshot.initialized && isActive;

  return {
    snapshot,

    connected,

    media: snapshot.media,

    status: snapshot.status,

    volume: snapshot.volume,

    muted: snapshot.muted,

    position: snapshot.position,

    duration: snapshot.duration,

    seekable: snapshot.seekable,

    speed: snapshot.speed,

    isLoading,
    isPlaying,
    isPaused,
    isBuffering,
    isActive,
    canControl,

    playbackError: snapshot.error,
    commandError,

    load,
    play,
    pause,
    stop,
    togglePlay,
    setVolume,
    setMute,
    toggleMute,
    shutdown,

    clearError: () => setCommandError(null),
  };
}

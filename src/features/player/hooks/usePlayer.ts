import { useCallback } from "react";

import type { PlaybackRequest } from "@/core/player/types";

import { playerRepository } from "@/infra/player/tauri-player.repository";
import { translateBackendError } from "@/infra/i18n/translate-error";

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
        setCommandError(translateBackendError(error));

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

  const selectAudioTrack = useCallback(
    (trackId: number) =>
      execute(() => playerRepository.selectAudioTrack(trackId)),
    [execute],
  );

  const selectSubtitleTrack = useCallback(
    (trackId: number | null) =>
      execute(() => playerRepository.selectSubtitleTrack(trackId)),
    [execute],
  );

  const disableSubtitles = useCallback(
    () => selectSubtitleTrack(null),
    [selectSubtitleTrack],
  );

  const seekAbsolute = useCallback(
    (position: number) =>
      execute(() => playerRepository.seekAbsolute(position)),
    [execute],
  );

  const seekRelative = useCallback(
    (offset: number) => execute(() => playerRepository.seekRelative(offset)),
    [execute],
  );

  const setSpeed = useCallback(
    (speed: number) => execute(() => playerRepository.setSpeed(speed)),
    [execute],
  );

  const shutdown = useCallback(
    () => execute(() => playerRepository.shutdown()),
    [execute],
  );

  const clearError = useCallback(
    () => setCommandError(null),
    [setCommandError],
  );

  const isLoading =
    snapshot.status === "loading" || snapshot.status === "ready";

  const isPlaying = snapshot.status === "playing";

  const isPaused = snapshot.status === "paused";

  const isBuffering = snapshot.status === "buffering";

  const isActive = isLoading || isPlaying || isPaused || isBuffering;

  const isLive = snapshot.media?.mediaType === "live";

  const isOnDemand =
    snapshot.media?.mediaType === "movie" ||
    snapshot.media?.mediaType === "series";

  const canControl = connected && snapshot.initialized && isActive;

  const isMediaReady =
    connected &&
    snapshot.initialized &&
    snapshot.media !== null &&
    (snapshot.status === "ready" || isPlaying || isPaused || isBuffering);

  const canSelectTracks = isMediaReady;

  const canSeek = isMediaReady && isOnDemand && snapshot.seekable === true;

  const canSetSpeed = isMediaReady && isOnDemand;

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

    tracks: snapshot.tracks,

    isLoading,
    isPlaying,
    isPaused,
    isBuffering,
    isActive,

    isLive,
    isOnDemand,
    isMediaReady,

    canControl,
    canSelectTracks,
    canSeek,
    canSetSpeed,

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

    selectAudioTrack,
    selectSubtitleTrack,
    disableSubtitles,

    seekAbsolute,
    seekRelative,
    setSpeed,

    shutdown,
    clearError,
  };
}

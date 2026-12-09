import { useCallback, useRef, useState } from "react";

import { usePlayer } from "./usePlayer";

import { usePlayerStore } from "../stores/usePlayerStore";

import { getTrackLabel } from "../utils/track-label";

export function usePlayerTracks(locale = "fr") {
  const { tracks, canSelectTracks, selectAudioTrack, selectSubtitleTrack } =
    usePlayer();

  const pendingRef = useRef(false);

  const [isSelecting, setIsSelecting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const audioTracks = tracks.audio;

  const subtitleTracks = tracks.subtitles;

  const selectedAudioTrack =
    audioTracks.find((track) => track.selected) ?? null;

  const selectedSubtitleTrack =
    subtitleTracks.find((track) => track.selected) ?? null;

  const selectedAudioId = selectedAudioTrack?.id ?? null;

  const selectedSubtitleId = selectedSubtitleTrack?.id ?? null;

  const hasAudioTracks = audioTracks.length > 0;

  const hasMultipleAudioTracks = audioTracks.length > 1;

  const hasSubtitleTracks = subtitleTracks.length > 0;

  const hasTracks = hasAudioTracks || hasSubtitleTracks;

  const hasTrackOptions = hasMultipleAudioTracks || hasSubtitleTracks;

  const subtitlesEnabled = selectedSubtitleTrack !== null;

  const audioLabel = selectedAudioTrack
    ? getTrackLabel(selectedAudioTrack, locale)
    : "Automatique";

  const subtitleLabel = selectedSubtitleTrack
    ? getTrackLabel(selectedSubtitleTrack, locale)
    : "Désactivés";

  const executeSelection = useCallback(
    async (operation: () => Promise<void>): Promise<boolean> => {
      if (!canSelectTracks || pendingRef.current) {
        return false;
      }

      pendingRef.current = true;

      setIsSelecting(true);
      setError(null);

      try {
        await operation();

        return true;
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Impossible de sélectionner cette piste.",
        );

        return false;
      } finally {
        pendingRef.current = false;

        setIsSelecting(false);
      }
    },
    [canSelectTracks],
  );

  const selectAudio = useCallback(
    async (trackId: number): Promise<boolean> => {
      const { snapshot } = usePlayerStore.getState();

      const track = snapshot.tracks.audio.find((track) => track.id === trackId);

      if (!track) {
        return false;
      }

      if (track.selected) {
        return true;
      }

      return executeSelection(() => selectAudioTrack(trackId));
    },
    [executeSelection, selectAudioTrack],
  );

  const selectSubtitle = useCallback(
    async (trackId: number | null): Promise<boolean> => {
      const { snapshot } = usePlayerStore.getState();

      if (trackId === null) {
        const enabled = snapshot.tracks.subtitles.some(
          (track) => track.selected,
        );

        if (!enabled) {
          return true;
        }

        return executeSelection(() => selectSubtitleTrack(null));
      }

      const track = snapshot.tracks.subtitles.find(
        (track) => track.id === trackId,
      );

      if (!track) {
        return false;
      }

      if (track.selected) {
        return true;
      }

      return executeSelection(() => selectSubtitleTrack(trackId));
    },
    [executeSelection, selectSubtitleTrack],
  );

  const disableSubtitles = useCallback(
    () => selectSubtitle(null),
    [selectSubtitle],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    audioTracks,
    subtitleTracks,

    selectedAudioTrack,
    selectedSubtitleTrack,

    selectedAudioId,
    selectedSubtitleId,

    audioLabel,
    subtitleLabel,

    hasAudioTracks,
    hasMultipleAudioTracks,
    hasSubtitleTracks,

    hasTracks,
    hasTrackOptions,

    subtitlesEnabled,

    canSelectTracks,

    isSelecting,
    error,

    selectAudio,
    selectSubtitle,
    disableSubtitles,

    clearError,
  };
}

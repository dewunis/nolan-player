import { useCallback, useEffect, useRef, useState } from "react";

import { usePlayer } from "./usePlayer";

import { usePlayerStore } from "../stores/usePlayerStore";

import {
  DEFAULT_SEEK_STEP,
  DEFAULT_PLAYBACK_SPEED,
} from "../constants/playback";

import {
  formatTime,
  formatRemainingTime,
  formatPlaybackSpeed,
} from "../utils/format-time";

interface PendingSeek {
  position: number;
  revision: number;
}

const SEEK_CONFIRMATION_TIMEOUT = 5000;

const SEEK_CONFIRMATION_TOLERANCE = 2;

function clampPosition(position: number, duration: number | null): number {
  if (!Number.isFinite(position)) {
    return 0;
  }

  const normalizedPosition = Math.max(0, position);

  if (duration === null || !Number.isFinite(duration) || duration <= 0) {
    return normalizedPosition;
  }

  return Math.min(normalizedPosition, duration);
}

export function usePlaybackControls() {
  const {
    snapshot,

    media,

    position,
    duration,
    speed,

    isOnDemand,

    canSeek,
    canSetSpeed,

    seekAbsolute,
    seekRelative,
    setSpeed,
  } = usePlayer();

  const [previewPosition, setPreviewPosition] = useState<number | null>(null);

  const [pendingSeek, setPendingSeek] = useState<PendingSeek | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const submittingRef = useRef(false);

  const generationRef = useRef(0);

  const actualPosition = clampPosition(position ?? 0, duration);

  const totalDuration =
    duration !== null && Number.isFinite(duration) && duration > 0
      ? duration
      : null;

  const currentSpeed = speed ?? DEFAULT_PLAYBACK_SPEED;

  const hasDuration = totalDuration !== null;

  const hasTimeline = isOnDemand && hasDuration;

  const canUseTimeline = canSeek && hasDuration;

  const isScrubbing = previewPosition !== null;

  const isSeeking = isSubmitting || pendingSeek !== null;

  const displayPosition = clampPosition(
    previewPosition ?? pendingSeek?.position ?? actualPosition,
    totalDuration,
  );

  const progress =
    totalDuration !== null ? (displayPosition / totalDuration) * 100 : 0;

  const forceHours = (totalDuration ?? 0) >= 3600;

  const elapsedLabel = formatTime(displayPosition, forceHours);

  const durationLabel =
    totalDuration !== null ? formatTime(totalDuration, forceHours) : "--:--";

  const remainingLabel = formatRemainingTime(
    displayPosition,
    totalDuration,
    forceHours,
  );

  const speedLabel = formatPlaybackSpeed(currentSpeed);

  const mediaKey = media
    ? JSON.stringify([media.playlistId, media.mediaType, media.mediaId])
    : null;

  const resetInteraction = useCallback(() => {
    generationRef.current += 1;

    submittingRef.current = false;

    setPreviewPosition(null);
    setPendingSeek(null);
    setIsSubmitting(false);
    setError(null);
  }, []);

  useEffect(() => {
    resetInteraction();
  }, [mediaKey, resetInteraction]);

  useEffect(() => {
    if (!canSeek) {
      setPreviewPosition(null);
      setPendingSeek(null);
    }
  }, [canSeek]);

  // Wait for MPV to report a position near
  // the requested seek target.
  useEffect(() => {
    if (
      pendingSeek === null ||
      position === null ||
      snapshot.revision <= pendingSeek.revision
    ) {
      return;
    }

    const difference = Math.abs(position - pendingSeek.position);

    if (difference <= SEEK_CONFIRMATION_TOLERANCE) {
      setPendingSeek(null);
    }
  }, [pendingSeek, position, snapshot.revision]);

  // Avoid displaying a pending position indefinitely.
  useEffect(() => {
    if (pendingSeek === null) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setPendingSeek((current) => (current === pendingSeek ? null : current));
    }, SEEK_CONFIRMATION_TIMEOUT);

    return () => window.clearTimeout(timeout);
  }, [pendingSeek]);

  const execute = useCallback(
    async (operation: () => Promise<void>): Promise<boolean> => {
      if (submittingRef.current) {
        return false;
      }

      const generation = generationRef.current;

      submittingRef.current = true;

      setIsSubmitting(true);
      setError(null);

      try {
        await operation();

        return generation === generationRef.current;
      } catch (error) {
        if (generation === generationRef.current) {
          setError(
            error instanceof Error
              ? error.message
              : "Impossible de modifier la lecture.",
          );
        }

        return false;
      } finally {
        if (generation === generationRef.current) {
          submittingRef.current = false;

          setIsSubmitting(false);
        }
      }
    },
    [],
  );

  const previewSeek = useCallback(
    (nextPosition: number) => {
      if (!canUseTimeline || !Number.isFinite(nextPosition)) {
        return;
      }

      setPreviewPosition(clampPosition(nextPosition, totalDuration));
    },
    [canUseTimeline, totalDuration],
  );

  const cancelSeek = useCallback(() => {
    setPreviewPosition(null);
  }, []);

  const seekTo = useCallback(
    async (nextPosition: number): Promise<boolean> => {
      if (
        !canSeek ||
        !Number.isFinite(nextPosition) ||
        nextPosition < 0 ||
        submittingRef.current
      ) {
        return false;
      }

      const target = clampPosition(nextPosition, totalDuration);

      const currentSnapshot = usePlayerStore.getState().snapshot;

      const currentMedia = currentSnapshot.media;

      const currentMediaKey = currentMedia
        ? JSON.stringify([
            currentMedia.playlistId,
            currentMedia.mediaType,
            currentMedia.mediaId,
          ])
        : null;

      if (currentMediaKey !== mediaKey) {
        return false;
      }

      const request: PendingSeek = {
        position: target,
        revision: currentSnapshot.revision,
      };

      setPreviewPosition(null);

      setPendingSeek(request);

      const result = await execute(() => seekAbsolute(target));

      if (!result) {
        setPendingSeek((current) => (current === request ? null : current));
      }

      return result;
    },
    [canSeek, totalDuration, mediaKey, execute, seekAbsolute],
  );

  const commitSeek = useCallback(
    async (nextPosition: number): Promise<boolean> => {
      const result = await seekTo(nextPosition);

      setPreviewPosition(null);

      return result;
    },
    [seekTo],
  );

  const seekBy = useCallback(
    (offset: number): Promise<boolean> => {
      if (!canSeek || !Number.isFinite(offset) || submittingRef.current) {
        return Promise.resolve(false);
      }

      setPreviewPosition(null);
      setPendingSeek(null);

      return execute(() => seekRelative(offset));
    },
    [canSeek, execute, seekRelative],
  );

  const seekForward = useCallback(
    (seconds = DEFAULT_SEEK_STEP) => seekBy(Math.abs(seconds)),
    [seekBy],
  );

  const seekBackward = useCallback(
    (seconds = DEFAULT_SEEK_STEP) => seekBy(-Math.abs(seconds)),
    [seekBy],
  );

  const changeSpeed = useCallback(
    (nextSpeed: number): Promise<boolean> => {
      if (
        !canSetSpeed ||
        !Number.isFinite(nextSpeed) ||
        nextSpeed < 0.5 ||
        nextSpeed > 2
      ) {
        return Promise.resolve(false);
      }

      return execute(() => setSpeed(nextSpeed));
    },
    [canSetSpeed, execute, setSpeed],
  );

  const resetSpeed = useCallback(
    () => changeSpeed(DEFAULT_PLAYBACK_SPEED),
    [changeSpeed],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    actualPosition,
    displayPosition,
    previewPosition,

    duration: totalDuration,

    speed: currentSpeed,

    progress,

    elapsedLabel,
    durationLabel,
    remainingLabel,
    speedLabel,

    hasDuration,
    hasTimeline,

    canSeek,
    canUseTimeline,
    canSetSpeed,

    isScrubbing,
    isSeeking,
    isSubmitting,

    error,

    previewSeek,
    commitSeek,
    cancelSeek,

    seekTo,
    seekBy,
    seekForward,
    seekBackward,

    changeSpeed,
    resetSpeed,

    clearError,
  };
}

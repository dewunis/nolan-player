import { useCallback, useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";

import type { PlaybackRequest } from "@/core/player/types";

import { playerRepository } from "@/infra/player/tauri-player.repository";
import { pipService } from "@/infra/player/tauri-pip.service";

import { usePlayerStore } from "../stores/usePlayerStore";

import { enqueuePlayback } from "../services/playback-queue";

interface UseMediaPlaybackOptions {
  request: PlaybackRequest;
  surfaceReady: boolean;
  enabled?: boolean;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function useMediaPlayback({
  request,
  surfaceReady,
  enabled = true,
}: UseMediaPlaybackOptions) {
  const snapshot = usePlayerStore(
    useShallow((state) => ({
      media: state.snapshot.media,
      status: state.snapshot.status,
      error: state.snapshot.error,
      seekable: state.snapshot.seekable,
    })),
  );

  const connected = usePlayerStore((state) => state.connected);

  const [requestError, setRequestError] = useState<string | null>(null);

  const [isRequesting, setIsRequesting] = useState(false);

  const [retryCount, setRetryCount] = useState(0);

  const { playlistId, mediaId, mediaType, streamFormat } = request;

  const validRequest =
    playlistId.trim().length > 0 &&
    Number.isSafeInteger(mediaId) &&
    mediaId > 0;

  useEffect(() => {
    if (!enabled || !validRequest || !connected || !surfaceReady) {
      setIsRequesting(false);

      return;
    }

    let disposed = false;

    setRequestError(null);
    setIsRequesting(true);

    const playbackRequest: PlaybackRequest = {
      playlistId,
      mediaId,
      mediaType,
      streamFormat,
    };

    void enqueuePlayback(async () => {
      if (disposed) {
        return;
      }

      await playerRepository.load(playbackRequest);
    })
      .catch((error) => {
        if (!disposed) {
          setRequestError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!disposed) {
          setIsRequesting(false);
        }
      });

    return () => {
      disposed = true;
    };
  }, [
    enabled,
    validRequest,
    connected,
    surfaceReady,
    playlistId,
    mediaId,
    mediaType,
    streamFormat,
    retryCount,
  ]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    return () => {
      void enqueuePlayback(async () => {
        try {
          await pipService.release();
        } finally {
          await playerRepository.shutdown();
        }
      }).catch((error) => {
        console.error(
          "[MediaPlayback] Shutdown failed:",
          getErrorMessage(error),
        );
      });
    };
  }, [enabled]);

  const retry = useCallback(() => {
    setRequestError(null);

    setRetryCount((current) => current + 1);
  }, []);

  const isCurrentMedia =
    snapshot.media?.playlistId === playlistId &&
    snapshot.media?.mediaId === mediaId &&
    snapshot.media?.mediaType === mediaType;

  const playbackError = isCurrentMedia
    ? (snapshot.error?.message ?? null)
    : null;

  const error = !validRequest
    ? "Demande de lecture invalide."
    : (requestError ?? playbackError);

  const isLoading =
    enabled &&
    validRequest &&
    !error &&
    (!connected ||
      !surfaceReady ||
      isRequesting ||
      !isCurrentMedia ||
      snapshot.status === "loading" ||
      snapshot.status === "ready");

  const isPlaying = isCurrentMedia && snapshot.status === "playing";

  const isPaused = isCurrentMedia && snapshot.status === "paused";

  const isBuffering = isCurrentMedia && snapshot.status === "buffering";

  const isStopped = isCurrentMedia && snapshot.status === "stopped";

  const isEnded = isCurrentMedia && snapshot.status === "ended";

  return {
    snapshot,

    connected,
    surfaceReady,
    isCurrentMedia,

    isLoading,
    isPlaying,
    isPaused,
    isBuffering,
    isStopped,
    isEnded,

    error,

    retry,
  };
}

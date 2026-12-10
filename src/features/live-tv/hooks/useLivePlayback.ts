import { useCallback, useEffect, useState } from "react";
import { useLiveRecovery } from "./useLiveRecovery";

import type { CatalogItem } from "@/core/iptv/catalog.types";
import type { StreamFormat } from "@/core/player/types";

import { usePlayerStore } from "@/features/player";

import { enqueuePlayback } from "@/features/player/services/playback-queue";

import { playerRepository } from "@/infra/player/tauri-player.repository";
import { pipService } from "@/infra/player/tauri-pip.service";

interface UseLivePlaybackOptions {
  playlistId: string | null;
  channel: CatalogItem | null;
  surfaceReady: boolean;
  streamFormat?: StreamFormat;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function useLivePlayback({
  playlistId,
  channel,
  surfaceReady,
  streamFormat = "ts",
}: UseLivePlaybackOptions) {
  const snapshot = usePlayerStore((state) => state.snapshot);

  const connected = usePlayerStore((state) => state.connected);

  const [requestError, setRequestError] = useState<string | null>(null);

  const [isRequesting, setIsRequesting] = useState(false);

  const [retryCount, setRetryCount] = useState(0);

  const channelId = channel?.id ?? null;

  useEffect(() => {
    if (!connected || !surfaceReady || !playlistId || channelId === null) {
      setIsRequesting(false);

      return;
    }

    let disposed = false;

    setRequestError(null);
    setIsRequesting(true);

    const request = {
      playlistId,
      mediaId: channelId,
      mediaType: "live" as const,
      streamFormat,
    };

    void enqueuePlayback(async () => {
      if (disposed) {
        return;
      }

      await playerRepository.load(request);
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
    connected,
    surfaceReady,
    playlistId,
    channelId,
    streamFormat,
    retryCount,
  ]);

  useEffect(() => {
    return () => {
      void enqueuePlayback(async () => {
        try {
          await pipService.release();
        } finally {
          await playerRepository.shutdown();
        }
      }).catch((error) => {
        console.error(
          "[LivePlayback] Shutdown failed:",
          getErrorMessage(error),
        );
      });
    };
  }, []);

  const retry = useCallback(() => {
    setRequestError(null);

    setRetryCount((value) => value + 1);
  }, []);

  const isCurrentMedia =
    channelId !== null &&
    snapshot.media?.playlistId === playlistId &&
    snapshot.media?.mediaId === channelId &&
    snapshot.media?.mediaType === "live";

  const playbackError = isCurrentMedia
    ? (snapshot.error?.message ?? null)
    : null;

  const error = requestError ?? playbackError;

  const isLoading =
    !!channel &&
    !error &&
    (!surfaceReady ||
      !connected ||
      isRequesting ||
      !isCurrentMedia ||
      snapshot.status === "loading" ||
      snapshot.status === "ready");

  const isPlaying = isCurrentMedia && snapshot.status === "playing";

  const isPaused = isCurrentMedia && snapshot.status === "paused";

  const isBuffering = isCurrentMedia && snapshot.status === "buffering";

  const isStopped =
    isCurrentMedia &&
    (snapshot.status === "stopped" || snapshot.status === "ended");

  useLiveRecovery({
    mediaKey: `${playlistId}:${channelId}:${streamFormat}`,
    enabled: connected && surfaceReady && channelId !== null && !isRequesting && !isPaused,
    isPlaying,
    isBuffering,
    hasError: Boolean(error),
    retry,
  });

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

    error,

    retry,
  };
}

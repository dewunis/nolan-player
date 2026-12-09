import { useEffect } from "react";

import {
  playerInteractionService,
  type PlayerInteraction,
} from "@/infra/player/tauri-player-interaction.service";

import { playerRepository } from "@/infra/player/tauri-player.repository";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";
import { pipService } from "@/infra/player/tauri-pip.service";

import { usePlayerStore } from "../stores/usePlayerStore";

import { DEFAULT_SEEK_STEP } from "../constants/playback";

function canSeekCurrentMedia(): boolean {
  const { snapshot, connected } = usePlayerStore.getState();

  if (!connected || !snapshot.initialized || !snapshot.media) {
    return false;
  }

  const isOnDemand =
    snapshot.media.mediaType === "movie" ||
    snapshot.media.mediaType === "series";

  const isReady =
    snapshot.status === "ready" ||
    snapshot.status === "playing" ||
    snapshot.status === "paused" ||
    snapshot.status === "buffering";

  return isOnDemand && isReady && snapshot.seekable === true;
}

export function useNativePlayerInteractions(enabled = true) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let disposed = false;
    let executing = false;

    let unsubscribe: (() => void) | undefined;

    async function handleInteraction(action: PlayerInteraction) {
      if (disposed || executing) {
        return;
      }

      executing = true;

      try {
        switch (action) {
          case "toggleFullscreen": {
            if (await pipService.isActive()) {
              return;
            }

            const fullscreen = await fullscreenService.isFullscreen();

            await fullscreenService.setFullscreen(!fullscreen);

            break;
          }

          case "exitFullscreen": {
            if (await fullscreenService.isFullscreen()) {
              await fullscreenService.setFullscreen(false);
            }

            break;
          }

          case "togglePip": {
            if (await pipService.isActive()) {
              await pipService.restore();

              break;
            }

            if (await fullscreenService.isFullscreen()) {
              await fullscreenService.setFullscreen(false);
            }

            await pipService.open();

            break;
          }

          case "seekBackward": {
            if (!canSeekCurrentMedia()) {
              break;
            }

            await playerRepository.seekRelative(-DEFAULT_SEEK_STEP);

            break;
          }

          case "seekForward": {
            if (!canSeekCurrentMedia()) {
              break;
            }

            await playerRepository.seekRelative(DEFAULT_SEEK_STEP);

            break;
          }
        }
      } catch (error) {
        if (!disposed) {
          usePlayerStore
            .getState()
            .setCommandError(
              error instanceof Error ? error.message : String(error),
            );
        }
      } finally {
        executing = false;
      }
    }

    async function initialize() {
      try {
        const cleanup = await playerInteractionService.subscribe((action) => {
          void handleInteraction(action);
        });

        if (disposed) {
          cleanup();

          return;
        }

        unsubscribe = cleanup;
      } catch (error) {
        console.error("[PlayerInteractions]", error);
      }
    }

    void initialize();

    return () => {
      disposed = true;

      unsubscribe?.();
    };
  }, [enabled]);
}

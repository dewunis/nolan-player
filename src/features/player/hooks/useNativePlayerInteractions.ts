import { useEffect } from "react";

import {
  playerInteractionService,
  type PlayerInteraction,
} from "@/infra/player/tauri-player-interaction.service";

import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";

import { pipService } from "@/infra/player/tauri-pip.service";

import { usePlayerStore } from "../stores/usePlayerStore";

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
        }
      } catch (error) {
        usePlayerStore
          .getState()
          .setCommandError(
            error instanceof Error ? error.message : String(error),
          );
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

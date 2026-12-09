import { useState } from "react";

import { usePlayer } from "../hooks/usePlayer";
import { useFullscreen } from "../hooks/useFullscreen";
import { usePictureInPicture } from "../hooks/usePictureInPicture";

import { overlayService } from "@/infra/player/tauri-overlay.service";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";
import { pipService } from "@/infra/player/tauri-pip.service";

import { PlayerControls } from "./PlayerControls";
import { PlayerOverlayContainer } from "./PlayerOverlayContainer";

export function PlayerOverlay() {
  const player = usePlayer();

  const pip = usePictureInPicture();

  const fullscreen = useFullscreen();

  const [transitioning, setTransitioning] =
    useState(false);

  const [transitionError, setTransitionError] =
    useState<string | null>(null);

  function handleReload() {
    void overlayService.reload().catch(console.error);
  }

  async function handlePictureInPicture() {
    if (transitioning) {
      return;
    }

    setTransitioning(true);
    setTransitionError(null);

    try {
      if (await fullscreenService.isFullscreen()) {
        await fullscreenService.setFullscreen(false);
      }

      await pipService.open();
    } catch (error) {
      setTransitionError(
        error instanceof Error
          ? error.message
          : String(error),
      );
    } finally {
      setTransitioning(false);
    }
  }

  function handleFullscreen() {
    if (
      transitioning ||
      fullscreen.isPending ||
      pip.isActive
    ) {
      return;
    }

    void fullscreen.toggle();
  }

  const error =
    transitionError ??
    fullscreen.error ??
    pip.error ??
    player.commandError ??
    undefined;

  return (
    <PlayerOverlayContainer>
      <div
        className="h-full w-full min-w-0"
        title={error}
      >
        <PlayerControls
          variant="overlay"
          isLive={player.isLive}
          isCurrentMedia={player.media !== null}
          isFullscreen={fullscreen.isFullscreen}
          isLoading={
            player.isLoading ||
            !player.connected ||
            pip.isPending ||
            fullscreen.isPending ||
            transitioning
          }
          onReload={handleReload}
          onPictureInPicture={handlePictureInPicture}
          onFullscreen={handleFullscreen}
        />
      </div>
    </PlayerOverlayContainer>
  );
}
import { useState } from "react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    <div className="relative h-full w-full">
      {(player.isLoading || player.isBuffering || player.snapshot.status === "error") && (
        <div className="absolute inset-0 flex items-center justify-center pb-16">
          <div role={player.snapshot.status === "error" ? "alert" : "status"} className="flex max-w-sm flex-col items-center gap-3 rounded-2xl bg-black/70 px-6 py-5 text-center text-white">
            {player.snapshot.status === "error" ? <WifiOff className="size-9" /> : <LoaderCircle className="size-10 animate-spin" />}
            <p className="text-sm font-medium">{player.snapshot.status === "error" ? "Lecture interrompue" : player.isBuffering ? "Mise en mémoire tampon..." : "Chargement de la vidéo..."}</p>
            {player.snapshot.status === "error" && <Button variant="secondary" onClick={handleReload}>Réessayer</Button>}
          </div>
        </div>
      )}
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
    </div>
  );
}

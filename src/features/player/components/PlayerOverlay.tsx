import { useState } from "react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { overlayService } from "@/infra/player/tauri-overlay.service";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";
import { pipService } from "@/infra/player/tauri-pip.service";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useFullscreen } from "../hooks/useFullscreen";
import { usePictureInPicture } from "../hooks/usePictureInPicture";
import { PlayerControls } from "./PlayerControls";
import { PlayerOverlayContainer } from "./PlayerOverlayContainer";
import { PipControls } from "./PipControls";

export function PlayerOverlay() {
  const { status, mediaType, reconnecting, connected, commandError } =
    usePlayerStore(
      useShallow((state) => ({
        status: state.snapshot.status,
        mediaType: state.snapshot.media?.mediaType,
        reconnecting: state.snapshot.reconnecting,
        connected: state.connected,
        commandError: state.commandError,
      })),
    );
  const pip = usePictureInPicture();
  const fullscreen = useFullscreen();
  const [transitioning, setTransitioning] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const loading = status === "loading" || status === "ready";
  const failed = status === "error";
  const busy = loading || status === "buffering" || reconnecting;
  const message = failed
    ? "Impossible de lire ce média. Le flux est peut-être indisponible."
    : reconnecting
      ? "Reconnexion en cours…"
      : status === "buffering"
        ? "Mise en mémoire tampon…"
        : status === "ended"
          ? "Lecture terminée."
          : mediaType === "live"
            ? "Connexion à la chaîne…"
            : mediaType === "series"
              ? "Chargement de l’épisode…"
              : "Chargement du film…";

  function handleReload() {
    void overlayService.reload().catch((error: unknown) => {
      setTransitionError(
        error instanceof Error ? error.message : String(error),
      );
    });
  }

  async function handlePictureInPicture() {
    if (transitioning) return;
    setTransitioning(true);
    setTransitionError(null);
    try {
      if (await fullscreenService.isFullscreen()) {
        await fullscreenService.setFullscreen(false);
      }
      await pipService.open();
    } catch (error) {
      setTransitionError(
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setTransitioning(false);
    }
  }

  return (
    <div className="relative h-full w-full">
      {pip.isActive && <PipControls />}
      {(busy || failed || status === "ended") && (
        <div
          className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center ${pip.isActive ? "" : "pb-24"}`}
        >
          <div
            role={failed ? "alert" : "status"}
            className="flex max-w-sm flex-col items-center gap-3 rounded-xl bg-black/70 px-6 py-4 text-center text-white"
          >
            {failed ? (
              <WifiOff className="size-8" aria-hidden />
            ) : busy ? (
              <LoaderCircle className="size-8 animate-spin" aria-hidden />
            ) : null}
            <p className="text-sm font-medium">{message}</p>
            {(failed || status === "ended") && (
              <Button
                className="pointer-events-auto"
                variant="secondary"
                onClick={handleReload}
              >
                {failed ? "Réessayer" : "Revoir"}
              </Button>
            )}
          </div>
        </div>
      )}
      {!pip.isActive && (
        <PlayerOverlayContainer>
          <div className="h-full w-full min-w-0">
            {(transitionError ||
              fullscreen.error ||
              pip.error ||
              commandError) && (
              <p
                role="alert"
                className="absolute inset-x-0 top-0 rounded-lg bg-black/80 p-2 text-xs text-white"
              >
                {transitionError ??
                  fullscreen.error ??
                  pip.error ??
                  commandError}
              </p>
            )}
            <PlayerControls
              variant="overlay"
              isLive={mediaType === "live"}
              isCurrentMedia={mediaType !== undefined}
              isFullscreen={fullscreen.isFullscreen}
              isLoading={
                loading ||
                !connected ||
                pip.isPending ||
                fullscreen.isPending ||
                transitioning
              }
              onReload={handleReload}
              onPictureInPicture={handlePictureInPicture}
              onFullscreen={() => {
                if (!transitioning && !fullscreen.isPending && !pip.isActive)
                  void fullscreen.toggle();
              }}
            />
          </div>
        </PlayerOverlayContainer>
      )}
    </div>
  );
}

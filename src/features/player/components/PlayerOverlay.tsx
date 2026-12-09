import { useState } from "react";

import { usePlayer } from "../hooks/usePlayer";
import { useFullscreen } from "../hooks/useFullscreen";
import { usePictureInPicture } from "../hooks/usePictureInPicture";

import { overlayService } from "@/infra/player/tauri-overlay.service";

import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";

import { pipService } from "@/infra/player/tauri-pip.service";

import { PlayerControls } from "./PlayerControls";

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

    return (
        <div className="flex h-full w-full flex-col justify-end bg-transparent">
            <div
                className="flex h-[58px] max-h-full w-full shrink-0 items-center justify-center rounded-xl bg-black/75 px-2 text-white"
                title={
                    transitionError ??
                    fullscreen.error ??
                    pip.error ??
                    player.commandError ??
                    undefined
                }
            >
                <PlayerControls
                    variant="overlay"
                    isLive={
                        player.media?.mediaType === "live"
                    }
                    isCurrentMedia={
                        player.media !== null
                    }
                    isFullscreen={
                        fullscreen.isFullscreen
                    }
                    isLoading={
                        player.isLoading ||
                        !player.connected ||
                        pip.isPending ||
                        fullscreen.isPending ||
                        transitioning
                    }
                    onReload={handleReload}
                    onPictureInPicture={() => {
                        void handlePictureInPicture();
                    }}
                    onFullscreen={handleFullscreen}
                />
            </div>
        </div>
    );
}
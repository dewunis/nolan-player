import { usePlayer } from "../hooks/usePlayer";

import {
    usePictureInPicture,
} from "../hooks/usePictureInPicture";

import {
    overlayService,
} from "@/infra/player/tauri-overlay.service";

import { PlayerControls } from "./PlayerControls";

export function PlayerOverlay() {
    const player = usePlayer();

    const pip = usePictureInPicture();

    function handleReload() {
        void overlayService
            .reload()
            .catch(console.error);
    }

    function handlePictureInPicture() {
        void pip.open();
    }

    return (
        <div
            className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-black/75 px-2 text-white"
            title={pip.error ?? player.commandError ?? undefined}
        >
            <PlayerControls
                variant="overlay"
                isLive={player.media?.mediaType === "live"}
                isCurrentMedia={player.media !== null}
                isLoading={
                    player.isLoading ||
                    !player.connected ||
                    pip.isPending
                }
                onReload={handleReload}
                onPictureInPicture={handlePictureInPicture}
            />
        </div>
    );
}
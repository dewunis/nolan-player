import { usePlayer } from "../hooks/usePlayer";

import {
    overlayService,
} from "@/infra/player/tauri-overlay.service";

import { PlayerControls } from "./PlayerControls";

export function PlayerOverlay() {
    const player = usePlayer();

    function handleReload() {
        void overlayService.reload().catch(console.error);
    }

    return (
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-black/75 px-2 text-white">
            <PlayerControls
                variant="overlay"
                isLive={player.media?.mediaType === "live"}
                isCurrentMedia={player.media !== null}
                isLoading={
                    player.isLoading ||
                    !player.connected
                }
                onReload={handleReload}
            />
        </div>
    );
}
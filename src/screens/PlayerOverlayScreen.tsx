import { useLayoutEffect } from "react";

import {
    PlayerOverlay,
} from "@/features/player/components/PlayerOverlay";

export function PlayerOverlayScreen() {
    useLayoutEffect(() => {
        document.documentElement.classList.remove("light");

        document.documentElement.classList.add(
            "dark",
            "player-overlay"
        );

        return () => {
            document.documentElement.classList.remove(
                "player-overlay"
            );
        };
    }, []);

    return (
        <main className="h-dvh w-full overflow-hidden bg-transparent">

            <PlayerOverlay />

        </main>
    );
}
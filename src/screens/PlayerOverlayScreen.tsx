import { useLayoutEffect } from "react";

import {
    PlayerOverlay,
    usePlayerShortcuts,
} from "@/features/player";

export function PlayerOverlayScreen() {
    usePlayerShortcuts();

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
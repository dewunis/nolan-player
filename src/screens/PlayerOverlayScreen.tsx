import { useLayoutEffect } from "react";

import {
    PlayerOverlay,
    usePlayerShortcuts,
} from "@/features/player";

export function PlayerOverlayScreen() {
    usePlayerShortcuts();

    useLayoutEffect(() => {
        const root = document.documentElement;

        root.classList.add("player-overlay");

        return () => {
            root.classList.remove("player-overlay");
        };
    }, []);

    return (
        <main className="h-dvh w-full overflow-hidden bg-transparent">
            <PlayerOverlay />
        </main>
    );
}
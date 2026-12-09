import {
    useEffect,
    useLayoutEffect,
} from "react";

import {
    PlayerOverlay,
} from "@/features/player/components/PlayerOverlay";

import {
    useFullscreen,
} from "@/features/player/hooks/useFullscreen";

export function PlayerOverlayScreen() {
    const fullscreen = useFullscreen();

    useLayoutEffect(() => {
        document.documentElement.classList.remove(
            "light"
        );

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

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (
                event.key === "Escape" &&
                fullscreen.isFullscreen
            ) {
                event.preventDefault();

                void fullscreen.exit();
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        fullscreen.isFullscreen,
        fullscreen.exit,
    ]);

    return (
        <main className="h-dvh w-full overflow-hidden bg-transparent">
            <PlayerOverlay />
        </main>
    );
}
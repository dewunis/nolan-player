import React from "react";
import ReactDOM from "react-dom/client";

import { HashRouter } from "react-router";

import { isTauri } from "@tauri-apps/api/core";

import {
    getCurrentWebviewWindow,
} from "@tauri-apps/api/webviewWindow";

import App from "./App";

import {
    AppWindowProvider,
} from "@/app/providers/AppWindowProvider";

import {
    ThemeProvider,
} from "@/app/providers/ThemeProvider";

import {
    QueryProvider,
} from "@/app/providers/QueryProvider";

import {
    PlayerInteractionProvider,
} from "@/app/providers/PlayerInteractionProvider";

import {
    PlaylistProvider,
} from "@/app/providers/PlaylistProvider";

import {
    PlayerProvider,
} from "@/app/providers/PlayerProvider";

import {
    TooltipProvider,
} from "@/components/ui/tooltip";

import {
    PlayerOverlayScreen,
} from "@/screens/PlayerOverlayScreen";

import {
    PictureInPictureScreen,
} from "@/screens/PictureInPictureScreen";

import "./App.css";

import "@/features/player/css/player-overlay.css";

const windowLabel = isTauri() ? getCurrentWebviewWindow().label : "main";

function Root() {
    if (windowLabel === "player-overlay") {
        return (
            <TooltipProvider>
                <PlayerProvider>
                    <PlayerOverlayScreen />
                </PlayerProvider>
            </TooltipProvider>
        );
    }

    if (windowLabel === "player-pip") {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");

        return (
            <TooltipProvider>
                <PlayerProvider>
                    <PictureInPictureScreen />
                </PlayerProvider>
            </TooltipProvider>
        );
    }

    return (
<ThemeProvider>
    <AppWindowProvider>
        <QueryProvider>
            <TooltipProvider>
                <PlaylistProvider>
                    <PlayerProvider>
                        <PlayerInteractionProvider>
                            <HashRouter>
                                <App />
                            </HashRouter>
                        </PlayerInteractionProvider>
                    </PlayerProvider>
                </PlaylistProvider>
            </TooltipProvider>
        </QueryProvider>
    </AppWindowProvider>
</ThemeProvider>
    );
}

ReactDOM.createRoot(
    document.getElementById("root")!
).render(
    <React.StrictMode>
        <Root />
    </React.StrictMode>
);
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

import "./App.css";

import "@/features/player/css/player-overlay.css";

const isPlayerOverlay =
    isTauri() &&
    getCurrentWebviewWindow().label === "player-overlay";

ReactDOM.createRoot(
    document.getElementById("root")!
).render(
    <React.StrictMode>
        {isPlayerOverlay ? (

            <TooltipProvider>
                <PlayerProvider>
                    <PlayerOverlayScreen />
                </PlayerProvider>
            </TooltipProvider>

        ) : (

            <ThemeProvider>
                <AppWindowProvider>
                    <QueryProvider>
                        <TooltipProvider>
                            <PlaylistProvider>
                                <PlayerProvider>
                                    <HashRouter>
                                        <App />
                                    </HashRouter>
                                </PlayerProvider>
                            </PlaylistProvider>
                        </TooltipProvider>
                    </QueryProvider>
                </AppWindowProvider>
            </ThemeProvider>

        )}
    </React.StrictMode>
);
import { useState } from "react";

import {
    Pause,
    Play,
    RefreshCw,
    Square,
    PictureInPicture2,
    Maximize,
    Minimize,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";

import { usePlayer } from "../hooks/usePlayer";

import { PlayerControlButton } from "./PlayerControlButton";
import { VolumeControl } from "./VolumeControl";
import { PlayerSettings } from "./PlayerSettings";

interface PlayerControlsProps {
    isLive?: boolean;
    isCurrentMedia?: boolean;
    isLoading?: boolean;

    variant?: "default" | "overlay";

    isFullscreen?: boolean;

    onReload: () => void;
    onPictureInPicture?: () => void;
    onFullscreen?: () => void;
}

export function PlayerControls({
    isLive = false,
    isCurrentMedia = true,
    isLoading = false,

    variant = "default",

    isFullscreen = false,

    onReload,
    onPictureInPicture,
    onFullscreen,
}: PlayerControlsProps) {
    const player = usePlayer();

    const [isExecuting, setIsExecuting] = useState(false);

    const isOverlay = variant === "overlay";

    const canControl =
        player.canControl &&
        isCurrentMedia &&
        !isLoading &&
        !isExecuting;

    const canReload =
        player.connected &&
        !isLoading &&
        !isExecuting;

    const needsReload =
        !isCurrentMedia ||
        player.status === "stopped" ||
        player.status === "ended" ||
        player.status === "error" ||
        player.status === "idle";

    const showPlayIcon =
        player.snapshot.paused ||
        needsReload;

    async function execute(
        operation: () => Promise<void>,
    ) {
        if (isExecuting) {
            return;
        }

        setIsExecuting(true);

        try {
            await operation();
        } catch {
            // Errors are exposed by usePlayer.
        } finally {
            setIsExecuting(false);
        }
    }

    function handlePlayback() {
        if (needsReload) {
            onReload();

            return;
        }

        void execute(player.togglePlay);
    }

    return (
        <div
            className={cn(
                "flex h-full w-full min-w-0 items-center justify-between gap-2 px-2",
                isOverlay
                    ? "bg-transparent text-white"
                    : "rounded-xl border bg-card",
            )}
        >
            {/* Playback controls */}
            <div className="flex shrink-0 items-center gap-0.5">
                <PlayerControlButton
                    icon={showPlayIcon ? Play : Pause}
                    label={showPlayIcon ? "Lire" : "Pause"}
                    disabled={
                        needsReload
                            ? !canReload
                            : !canControl
                    }
                    onClick={handlePlayback}
                />

                <PlayerControlButton
                    icon={Square}
                    label="Arrêter"
                    disabled={!canControl}
                    onClick={() => {
                        void execute(player.stop);
                    }}
                />

                <PlayerControlButton
                    icon={RefreshCw}
                    label="Recharger"
                    disabled={!canReload}
                    onClick={onReload}
                />
            </div>

            {/* Volume controls */}
            <div className="flex min-w-0 flex-1 items-center justify-center">
                <VolumeControl
                    volume={player.volume ?? 100}
                    muted={player.muted ?? false}
                    disabled={
                        !player.connected ||
                        !player.snapshot.initialized ||
                        !isCurrentMedia ||
                        isLoading
                    }
                    onVolumeChange={player.setVolume}
                    onMuteChange={player.setMute}
                />
            </div>

            {/* Display controls */}
            <div className="flex shrink-0 items-center gap-1">
                {isLive && (
                    <Badge
                        variant="secondary"
                        className="gap-1.5 bg-white/10 text-white"
                    >
                        <span className="size-2 rounded-full bg-red-500" />

                        LIVE
                    </Badge>
                )}

                <PlayerSettings
                    variant={variant}
                    disabled={!canControl}
                />

                {onPictureInPicture && (
                    <PlayerControlButton
                        icon={PictureInPicture2}
                        label="Mini-lecteur"
                        disabled={!canControl}
                        onClick={onPictureInPicture}
                    />
                )}

                {onFullscreen && (
                    <PlayerControlButton
                        icon={
                            isFullscreen
                                ? Minimize
                                : Maximize
                        }
                        label={
                            isFullscreen
                                ? "Quitter le plein écran"
                                : "Plein écran"
                        }
                        disabled={
                            !isFullscreen &&
                            !canControl
                        }
                        onClick={onFullscreen}
                    />
                )}
            </div>
        </div>
    );
}
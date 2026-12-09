import { useState } from "react";

import {
    Pause,
    Play,
    RefreshCw,
    Square,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import { cn } from "@/lib/utils";

import { usePlayer } from "../hooks/usePlayer";

import { PlayerControlButton } from "./PlayerControlButton";
import { VolumeControl } from "./VolumeControl";

interface PlayerControlsProps {
    isLive?: boolean;
    isCurrentMedia?: boolean;
    isLoading?: boolean;
    variant?: "default" | "overlay";
    onReload: () => void;
}

export function PlayerControls({
    isLive = false,
    isCurrentMedia = true,
    isLoading = false,
    variant = "default",
    onReload,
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
        player.isPaused ||
        player.snapshot.paused ||
        needsReload;

    async function execute(
        operation: () => Promise<void>
    ) {
        if (isExecuting) {
            return;
        }

        setIsExecuting(true);

        try {
            await operation();
        } catch {
            // usePlayer exposes commandError.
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

    function handleStop() {
        void execute(player.stop);
    }

    return (
        <div
            className={cn(
                "flex min-w-0 items-center gap-1 p-1.5",
                isOverlay
                    ? "rounded-lg border-0 bg-transparent text-white"
                    : "flex-wrap rounded-xl border bg-card"
            )}
        >
            <PlayerControlButton
                icon={showPlayIcon ? Play : Pause}
                label={showPlayIcon ? "Lire" : "Mettre en pause"}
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
                onClick={handleStop}
            />

            <PlayerControlButton
                icon={RefreshCw}
                label="Recharger"
                disabled={!canReload}
                onClick={onReload}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-6"
            />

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

            <div className="flex-1" />

            {isLive && (
                <Badge
                    variant="secondary"
                    className="mr-2 shrink-0 gap-1.5"
                >
                    <span className="size-2 rounded-full bg-red-500" />

                    LIVE
                </Badge>
            )}

            {!isOverlay && player.commandError && (
                <p
                    role="alert"
                    className="basis-full px-2 pb-1 text-xs text-destructive"
                >
                    {player.commandError}
                </p>
            )}
        </div>
    );
}
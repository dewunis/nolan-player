import { useState } from "react";

import {
    Maximize,
    Minimize,
    Pause,
    PictureInPicture2,
    Play,
    RefreshCw,
    Square,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { usePlayer } from "../hooks/usePlayer";
import { usePlaybackControls } from "../hooks/usePlaybackControls";

import { PlayerControlButton } from "./PlayerControlButton";
import { PlayerSettings } from "./PlayerSettings";
import { PlayerTimeline } from "./PlayerTimeline";
import { SeekControls } from "./SeekControls";
import { VolumeControl } from "./VolumeControl";

interface PlayerControlsProps {
    isLive?: boolean;
    isCurrentMedia?: boolean;
    isLoading?: boolean;
    variant?: "default" | "overlay";
    isFullscreen?: boolean;
    onReload: () => void | Promise<void>;
    onPictureInPicture?: () => void | Promise<void>;
    onFullscreen?: () => void | Promise<void>;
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

    const playbackControls = usePlaybackControls();

    const [isExecuting, setIsExecuting] = useState(false);

    const loading =
        isLoading ||
        (isCurrentMedia && player.isLoading);

    const needsReload =
        !isCurrentMedia ||
        player.status === "idle" ||
        player.status === "stopped" ||
        player.status === "ended" ||
        player.status === "error";

    const canControl =
        player.canControl &&
        isCurrentMedia &&
        !loading &&
        !isExecuting;

    const canReload =
        player.connected &&
        !loading &&
        !isExecuting;

    const showTimeline =
        isCurrentMedia &&
        !isLive &&
        playbackControls.hasTimeline;

    async function execute(
        operation: () => void | Promise<void>,
    ) {
        if (isExecuting) {
            return;
        }

        setIsExecuting(true);

        try {
            await operation();
        } catch {
            // Player command errors are handled by usePlayer.
        } finally {
            setIsExecuting(false);
        }
    }

    function handlePlayPause() {
        if (needsReload) {
            void execute(onReload);
            return;
        }

        void execute(player.togglePlay);
    }

    function handleStop() {
        void execute(player.stop);
    }

    function handleReload() {
        void execute(onReload);
    }

    return (
        <div
            className={cn(
                "flex h-full w-full min-w-0 flex-col justify-center",
                showTimeline && "gap-2",
            )}
        >
            {showTimeline && (
                <PlayerTimeline
                    controls={playbackControls}
                    disabled={!canControl}
                />
            )}

            <div className="flex w-full min-w-0 shrink-0 items-center justify-between gap-2">
                {/* Playback controls */}
                <div className="flex shrink-0 items-center gap-1">
                    <PlayerControlButton
                        icon={
                            !needsReload && player.isPlaying
                                ? Pause
                                : Play
                        }
                        label={
                            !needsReload && player.isPlaying
                                ? "Mettre en pause"
                                : "Lire"
                        }
                        disabled={
                            needsReload
                                ? !canReload
                                : !canControl
                        }
                        onClick={handlePlayPause}
                    />

                    <PlayerControlButton
                        icon={Square}
                        label="Arrêter la lecture"
                        disabled={!canControl}
                        onClick={handleStop}
                    />

                    <PlayerControlButton
                        icon={RefreshCw}
                        label="Recharger le média"
                        disabled={!canReload}
                        onClick={handleReload}
                    />

                    {isCurrentMedia && !isLive && (
                        <SeekControls
                            controls={playbackControls}
                            disabled={!canControl}
                        />
                    )}
                </div>

                {/* Volume */}
                <div
                    className={cn(
                        "flex min-w-0 items-center justify-center",
                        variant === "overlay"
                            ? "w-[20%]"
                            : "w-[28%]",
                    )}
                >
                    <VolumeControl
                        volume={player.volume ?? 100}
                        muted={player.muted ?? false}
                        disabled={!canControl}
                        onVolumeChange={player.setVolume}
                        onMuteChange={player.setMute}
                    />
                </div>

                {/* Additional controls */}
                <div className="flex shrink-0 items-center gap-1">
                    {isLive && (
                        <div className="mr-1 flex items-center gap-1.5 rounded-md bg-red-500/10 px-2 py-1">
                            <span className="size-1.5 rounded-full bg-red-500" />

                            <span className="text-xs font-semibold text-red-500">
                                LIVE
                            </span>
                        </div>
                    )}

                    <PlayerSettings
                        variant={variant}
                        disabled={!canControl}
                        playbackControls={
                            isCurrentMedia && !isLive
                                ? playbackControls
                                : undefined
                        }
                    />

                    {onPictureInPicture && (
                        <PlayerControlButton
                            icon={PictureInPicture2}
                            label="Image dans l'image"
                            disabled={!canControl}
                            onClick={() => {
                                void execute(onPictureInPicture);
                            }}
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
                            disabled={!canControl}
                            onClick={() => {
                                void execute(onFullscreen);
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
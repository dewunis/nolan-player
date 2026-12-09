import { useEffect, useState } from "react";
import { Clock, Tv } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
} from "@/components/ui/empty";

import { Icon } from "@/components/common/Icon";

import type { CatalogItem } from "@/core/iptv/catalog.types";

import {
    NativeVideoSurface,
    PlayerControls,
    usePlayerOverlay,
    useFullscreen,
    usePlayerShortcuts,
} from "@/features/player";

import { usePlaylistStore } from "@/features/playlists";
import { FavoriteButton } from "@/features/favorites";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";

import { useLivePlayback } from "../hooks/useLivePlayback";

import { ChannelLogo } from "./ChannelLogo";
import { LivePlaybackStatus } from "./LivePlaybackStatus";

interface ChannelPreviewProps {
    channel: CatalogItem | null;
}

interface SelectedChannelPreviewProps {
    channel: CatalogItem;
}

function EmptyChannelPreview() {
    return (
        <div className="flex h-full min-h-0 flex-1 items-center justify-center p-6">
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <Icon icon={Tv} />
                    </EmptyMedia>

                    <EmptyTitle>
                        Aucune chaîne sélectionnée
                    </EmptyTitle>

                    <EmptyDescription>
                        Sélectionnez une chaîne pour commencer à regarder.
                    </EmptyDescription>
                </EmptyHeader>
            </Empty>
        </div>
    );
}

function SelectedChannelPreview({
    channel,
}: SelectedChannelPreviewProps) {
    const playlistId = usePlaylistStore(
        (state) => state.activePlaylistId
    );

    const [surfaceReady, setSurfaceReady] = useState(false);

    const fullscreen = useFullscreen();

    const playback = useLivePlayback({
        playlistId,
        channel,
        surfaceReady,
        streamFormat: "ts",
    });

    const overlay = usePlayerOverlay({
        enabled:
            surfaceReady &&
            playback.connected &&
            playback.isCurrentMedia,
        onReload: playback.retry,
    });

    usePlayerShortcuts({
        enabled:
            playback.connected &&
            playback.isCurrentMedia,
    });

    useEffect(() => {
        return () => {
            void fullscreenService
                .isFullscreen()
                .then((active) => {
                    if (active) {
                        return fullscreenService.setFullscreen(false);
                    }
                })
                .catch(console.error);
        };
    }, []);

    return (
        <div
            className={cn(
                "flex h-full min-h-0 min-w-0 flex-col overflow-hidden",
                fullscreen.isFullscreen && "bg-black"
            )}
        >
            <div
                className={cn(
                    "flex min-h-0 min-w-0 flex-1 flex-col",
                    fullscreen.isFullscreen
                        ? "gap-0"
                        : "gap-4 p-5"
                )}
            >
                {/* Video area */}
                <div
                    className={cn(
                        "flex min-h-0 min-w-0 flex-1 items-center justify-center",
                        !fullscreen.isFullscreen && "@container/player"
                    )}
                >
                    <NativeVideoSurface
                        enabled
                        className={
                            fullscreen.isFullscreen
                                ? "h-full w-full aspect-auto rounded-none"
                                : "aspect-video w-full max-h-full rounded-xl"
                        }
                        onReadyChange={setSurfaceReady}
                    />
                </div>

                {/* Fallback controls */}
                {overlay.error && (
                    <div className="shrink-0">
                        <PlayerControls
                            isLive
                            isCurrentMedia={playback.isCurrentMedia}
                            isLoading={playback.isLoading}
                            isFullscreen={fullscreen.isFullscreen}
                            onReload={playback.retry}
                            onFullscreen={() => {
                                void fullscreen.toggle();
                            }}
                        />
                    </div>
                )}

                {/* Channel details */}
                <div
                    className={cn(
                        "flex shrink-0 flex-col gap-4",
                        fullscreen.isFullscreen && "hidden"
                    )}
                >
                    <LivePlaybackStatus
                        connected={playback.connected}
                        surfaceReady={playback.surfaceReady}
                        isLoading={playback.isLoading}
                        isPlaying={playback.isPlaying}
                        isPaused={playback.isPaused}
                        isBuffering={playback.isBuffering}
                        isStopped={playback.isStopped}
                        error={playback.error}
                        onRetry={playback.retry}
                    />

                    <div className="flex min-w-0 items-center gap-4 rounded-xl border bg-card p-4">
                        <ChannelLogo
                            name={channel.name}
                            image={channel.image}
                            className="size-14 shrink-0"
                        />

                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <h2 className="truncate text-lg font-semibold">
                                {channel.name}
                            </h2>

                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary">
                                    <span className="size-2 rounded-full bg-red-500" />
                                    Live TV
                                </Badge>

                                {channel.tvArchive && (
                                    <Badge variant="outline">
                                        <Icon
                                            icon={Clock}
                                            className="size-3"
                                        />

                                        Catch-up

                                        {channel.tvArchiveDuration > 0 &&
                                            ` · ${channel.tvArchiveDuration} j`}
                                    </Badge>
                                )}
                            </div>
                        </div>
                        <FavoriteButton mediaType="live" mediaId={channel.id} />
                    </div>
                </div>
            </div>
        </div>
    );
}

export function ChannelPreview({
    channel,
}: ChannelPreviewProps) {
    if (!channel) {
        return <EmptyChannelPreview />;
    }

    return <SelectedChannelPreview channel={channel} />;
}

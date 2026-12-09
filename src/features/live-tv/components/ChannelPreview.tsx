import {
    useEffect,
    useState,
} from "react";

import {
    CalendarDays,
    Clock,
    Tv,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
} from "@/components/ui/empty";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

import { Icon } from "@/components/common/Icon";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import {
    NativeVideoSurface,
    PlayerControls,
    usePlayerOverlay,
} from "@/features/player";

import {
    useFullscreen,
} from "@/features/player/hooks/useFullscreen";

import {
    usePlaylistStore,
} from "@/features/playlists";

import {
    fullscreenService,
} from "@/infra/player/tauri-fullscreen.service";

import {
    useLivePlayback,
} from "../hooks/useLivePlayback";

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
                        Sélectionnez une chaîne pour
                        commencer à regarder.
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

    const [surfaceReady, setSurfaceReady] =
        useState(false);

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

    useEffect(() => {
        return () => {
            void fullscreenService
                .isFullscreen()
                .then((active) => {
                    if (active) {
                        return fullscreenService
                            .setFullscreen(false);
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
            {/* Native video player */}
            <div
                className={cn(
                    "flex min-w-0 flex-col",
                    fullscreen.isFullscreen
                        ? "min-h-0 flex-1"
                        : "shrink-0 gap-3 p-5 pb-3"
                )}
            >
                <NativeVideoSurface
                    enabled
                    className={
                        fullscreen.isFullscreen
                            ? "h-full min-h-0 flex-1 aspect-auto rounded-none"
                            : "aspect-video rounded-xl"
                    }
                    onReadyChange={setSurfaceReady}
                />

                {overlay.error && (
                    <PlayerControls
                        isLive
                        isCurrentMedia={
                            playback.isCurrentMedia
                        }
                        isLoading={playback.isLoading}
                        isFullscreen={
                            fullscreen.isFullscreen
                        }
                        onReload={playback.retry}
                        onFullscreen={() => {
                            void fullscreen.toggle();
                        }}
                    />
                )}
            </div>

            {/* Channel details */}
            <ScrollArea
                className={cn(
                    "min-h-0 min-w-0 flex-1",
                    fullscreen.isFullscreen && "hidden"
                )}
            >
                <div className="flex flex-col gap-5 px-5 pb-5">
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

                    <div className="flex min-w-0 items-center gap-4">
                        <ChannelLogo
                            name={channel.name}
                            image={channel.image}
                            className="size-16 shrink-0"
                        />

                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <h2 className="truncate text-xl font-semibold">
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
                    </div>

                    <Separator />

                    <section className="flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <Icon
                                icon={CalendarDays}
                                className="size-5 text-muted-foreground"
                            />

                            <h3 className="text-base font-semibold">
                                Programme TV
                            </h3>
                        </div>

                        <div className="rounded-lg border bg-card">
                            <Empty className="min-h-40">
                                <EmptyHeader>
                                    <EmptyMedia variant="icon">
                                        <Icon icon={CalendarDays} />
                                    </EmptyMedia>

                                    <EmptyTitle>
                                        Programme indisponible
                                    </EmptyTitle>

                                    <EmptyDescription>
                                        Les informations du programme
                                        TV seront disponibles
                                        prochainement.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        </div>
                    </section>
                </div>
            </ScrollArea>
        </div>
    );
}

export function ChannelPreview({
    channel,
}: ChannelPreviewProps) {
    if (!channel) {
        return <EmptyChannelPreview />;
    }

    return (
        <SelectedChannelPreview channel={channel} />
    );
}
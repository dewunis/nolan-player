import {
    AudioLines,
    Captions,
    LoaderCircle,
    Settings,
} from "lucide-react";

import type { MediaTrack } from "@/core/player/types";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { usePlayerTracks } from "../hooks/usePlayerTracks";
import { usePlayerSettingsMenu } from "../hooks/usePlayerSettingsMenu";

import { usePlayerStore } from "../stores/usePlayerStore";

import {
    getTrackLabel,
    getTrackDescription,
} from "../utils/track-label";

interface PlayerSettingsProps {
    disabled?: boolean;

    variant?: "default" | "overlay";
}

interface TrackItemContentProps {
    track: MediaTrack;
}

function TrackItemContent({
    track,
}: TrackItemContentProps) {
    const description = getTrackDescription(track);

    return (
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">
                {getTrackLabel(track)}
            </span>

            {description && (
                <span className="truncate text-xs text-muted-foreground">
                    {description}
                </span>
            )}
        </div>
    );
}

export function PlayerSettings({
    disabled = false,
    variant = "default",
}: PlayerSettingsProps) {
    const tracks = usePlayerTracks();

    const mediaKey = usePlayerStore((state) => {
        const media = state.snapshot.media;

        if (!media) {
            return null;
        }

        return JSON.stringify([
            media.playlistId,
            media.mediaType,
            media.mediaId,
        ]);
    });

    const isOverlay = variant === "overlay";

    const enabled =
        !disabled && tracks.canSelectTracks;

    const menu = usePlayerSettingsMenu({
        nativeOverlay: isOverlay,
        enabled,
        mediaKey,
    });

    function handleAudioChange(value: unknown) {
        const trackId = Number(value);

        if (
            !Number.isSafeInteger(trackId) ||
            trackId <= 0
        ) {
            return;
        }

        void tracks.selectAudio(trackId);
    }

    function handleSubtitleChange(value: unknown) {
        if (value === "off") {
            void tracks.disableSubtitles();

            return;
        }

        const trackId = Number(value);

        if (
            !Number.isSafeInteger(trackId) ||
            trackId <= 0
        ) {
            return;
        }

        void tracks.selectSubtitle(trackId);
    }

    function handleOpenChange(open: boolean) {
        if (open) {
            tracks.clearError();
        }

        void menu.onOpenChange(open);
    }

    return (
        <DropdownMenu
            open={menu.open}
            onOpenChange={handleOpenChange}
            modal={false}
        >
            <DropdownMenuTrigger
                disabled={!enabled}
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-10 shrink-0"
                        aria-label="Paramètres de lecture"
                        title="Paramètres de lecture"
                    />
                }
            >
                {menu.opening || tracks.isSelecting ? (
                    <LoaderCircle className="size-5 animate-spin" />
                ) : (
                    <Settings className="size-5" />
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                side={isOverlay ? "top" : "bottom"}
                align="end"
                sideOffset={8}
                className={
                    isOverlay
                        ? "w-64 max-w-[calc(100vw_-_16px)] max-h-[calc(100dvh_-_72px)] overflow-y-auto overscroll-contain"
                        : "w-64 max-h-80 overflow-y-auto overscroll-contain"
                }
            >
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="text-sm font-semibold">
                        Paramètres de lecture
                    </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {/* Audio tracks */}
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center gap-2 text-muted-foreground">
                        <AudioLines className="size-4" />

                        Audio
                    </DropdownMenuLabel>

                    {tracks.hasAudioTracks ? (
                        <DropdownMenuRadioGroup
                            value={
                                tracks.selectedAudioId === null
                                    ? ""
                                    : String(tracks.selectedAudioId)
                            }
                            onValueChange={handleAudioChange}
                        >
                            {tracks.audioTracks.map((track) => (
                                <DropdownMenuRadioItem
                                    key={track.id}
                                    value={String(track.id)}
                                    disabled={
                                        !enabled || tracks.isSelecting
                                    }
                                    closeOnClick={false}
                                    className="min-h-9 py-2"
                                >
                                    <TrackItemContent track={track} />
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    ) : (
                        <p className="px-2 py-2 text-xs text-muted-foreground">
                            Aucune piste audio disponible
                        </p>
                    )}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {/* Subtitle tracks */}
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center gap-2 text-muted-foreground">
                        <Captions className="size-4" />

                        Sous-titres
                    </DropdownMenuLabel>

                    {tracks.hasSubtitleTracks ? (
                        <DropdownMenuRadioGroup
                            value={
                                tracks.selectedSubtitleId === null
                                    ? "off"
                                    : String(tracks.selectedSubtitleId)
                            }
                            onValueChange={handleSubtitleChange}
                        >
                            <DropdownMenuRadioItem
                                value="off"
                                disabled={
                                    !enabled || tracks.isSelecting
                                }
                                closeOnClick={false}
                                className="min-h-9"
                            >
                                Désactivés
                            </DropdownMenuRadioItem>

                            {tracks.subtitleTracks.map((track) => (
                                <DropdownMenuRadioItem
                                    key={track.id}
                                    value={String(track.id)}
                                    disabled={
                                        !enabled || tracks.isSelecting
                                    }
                                    closeOnClick={false}
                                    className="min-h-9 py-2"
                                >
                                    <TrackItemContent track={track} />
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    ) : (
                        <p className="px-2 py-2 text-xs text-muted-foreground">
                            Aucun sous-titre disponible
                        </p>
                    )}
                </DropdownMenuGroup>

                {tracks.error && (
                    <>
                        <DropdownMenuSeparator />

                        <p
                            role="alert"
                            className="px-2 py-1.5 text-xs text-destructive"
                        >
                            {tracks.error}
                        </p>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
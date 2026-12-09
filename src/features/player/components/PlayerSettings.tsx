import {
    AudioLines,
    Captions,
    LoaderCircle,
    Settings,
} from "lucide-react";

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

import type { MediaTrack } from "@/core/player/types";

import { usePlayer } from "../hooks/usePlayer";
import { usePlayerTracks } from "../hooks/usePlayerTracks";
import { usePlayerSettingsMenu } from "../hooks/usePlayerSettingsMenu";

import type { usePlaybackControls } from "../hooks/usePlaybackControls";

import {
    getTrackLabel,
    getTrackDescription,
} from "../utils/track-label";

import { PlaybackSpeedMenu } from "./PlaybackSpeedMenu";

interface PlayerSettingsProps {
    variant?: "default" | "overlay";
    disabled?: boolean;
    playbackControls?: ReturnType<typeof usePlaybackControls>;
}

interface TrackItemContentProps {
    track: MediaTrack;
}

function TrackItemContent({ track }: TrackItemContentProps) {
    const label = getTrackLabel(track);
    const description = getTrackDescription(track);

    return (
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm">{label}</span>

            {description && (
                <span className="truncate text-xs text-muted-foreground">
                    {description}
                </span>
            )}
        </div>
    );
}

export function PlayerSettings({
    variant = "default",
    disabled = false,
    playbackControls,
}: PlayerSettingsProps) {
    const player = usePlayer();

    const tracks = usePlayerTracks();

    const media = player.media;

    const enabled =
        !disabled && tracks.canSelectTracks;

    const mediaKey = media
        ? JSON.stringify([
            media.playlistId,
            media.mediaType,
            media.mediaId,
        ])
        : null;

    const menu = usePlayerSettingsMenu({
        nativeOverlay: variant === "overlay",
        enabled,
        mediaKey,
    });

    const isBusy =
        menu.opening ||
        tracks.isSelecting ||
        playbackControls?.isSubmitting === true;

    const selectedAudioId =
        tracks.selectedAudioTrack?.id ?? null;

    const selectedSubtitleId =
        tracks.selectedSubtitleTrack?.id ?? null;

    function handleAudioChange(value: string) {
        const trackId = Number(value);

        if (!Number.isSafeInteger(trackId) || trackId <= 0) {
            return;
        }

        void tracks.selectAudio(trackId);
    }

    function handleSubtitleChange(value: string) {
        if (value === "off") {
            void tracks.disableSubtitles();
            return;
        }

        const trackId = Number(value);

        if (!Number.isSafeInteger(trackId) || trackId <= 0) {
            return;
        }

        void tracks.selectSubtitle(trackId);
    }

    return (
        <DropdownMenu
            modal={false}
            open={menu.open}
            onOpenChange={menu.onOpenChange}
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
                {isBusy ? (
                    <LoaderCircle className="size-5 animate-spin" />
                ) : (
                    <Settings className="size-5" />
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                side={variant === "overlay" ? "top" : "bottom"}
                align="end"
                sideOffset={8}
                className={
                    variant === "overlay"
                        ? "w-64 max-w-[calc(100vw_-_16px)] overflow-y-auto overscroll-contain"
                        : "w-64 max-h-80 overflow-y-auto overscroll-contain"
                }
            >
                {/* Audio tracks */}
                <DropdownMenuGroup>
                    <DropdownMenuLabel>
                        <div className="flex items-center gap-2">
                            <AudioLines className="size-4" />

                            <span>Audio</span>
                        </div>
                    </DropdownMenuLabel>

                    {tracks.audioTracks.length > 0 ? (
                        <DropdownMenuRadioGroup
                            value={
                                selectedAudioId !== null
                                    ? String(selectedAudioId)
                                    : ""
                            }
                            onValueChange={handleAudioChange}
                        >
                            {tracks.audioTracks.map((track) => (
                                <DropdownMenuRadioItem
                                    key={track.id}
                                    value={String(track.id)}
                                    disabled={!enabled || isBusy}
                                    closeOnClick={false}
                                >
                                    <TrackItemContent track={track} />
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    ) : (
                        <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            Aucune piste audio disponible
                        </div>
                    )}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                {/* Subtitle tracks */}
                {/* Subtitle tracks */}
                <DropdownMenuGroup>
                    <DropdownMenuLabel>
                        <div className="flex items-center gap-2">
                            <Captions className="size-4" />
                            <span>Sous-titres</span>
                        </div>
                    </DropdownMenuLabel>

                    {tracks.subtitleTracks.length > 0 ? (
                        <DropdownMenuRadioGroup
                            value={
                                selectedSubtitleId !== null
                                    ? String(selectedSubtitleId)
                                    : "off"
                            }
                            onValueChange={handleSubtitleChange}
                        >
                            <DropdownMenuRadioItem
                                value="off"
                                disabled={!enabled || isBusy}
                                closeOnClick={false}
                            >
                                Désactivés
                            </DropdownMenuRadioItem>

                            {tracks.subtitleTracks.map((track) => (
                                <DropdownMenuRadioItem
                                    key={track.id}
                                    value={String(track.id)}
                                    disabled={!enabled || isBusy}
                                    closeOnClick={false}
                                >
                                    <TrackItemContent track={track} />
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    ) : (
                        <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            Aucun sous-titre disponible
                        </div>
                    )}
                </DropdownMenuGroup>

                {/* Playback speed */}
                {playbackControls && (
                    <PlaybackSpeedMenu
                        controls={playbackControls}
                        disabled={!enabled || isBusy}
                    />
                )}

                {/* Track selection error */}
                {tracks.error && (
                    <>
                        <DropdownMenuSeparator />

                        <div
                            role="alert"
                            className="px-2 py-1.5 text-xs text-destructive"
                        >
                            {tracks.error}
                        </div>
                    </>
                )}

                {/* Playback controls error */}
                {playbackControls?.error && (
                    <>
                        <DropdownMenuSeparator />

                        <div
                            role="alert"
                            className="px-2 py-1.5 text-xs text-destructive"
                        >
                            {playbackControls.error}
                        </div>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
import {
    useRef,
    useState,
} from "react";

import {
    Play,
    Clapperboard,
    ExternalLink,
    LoaderCircle,
} from "lucide-react";

import { openUrl } from "@tauri-apps/plugin-opener";

import { Button } from "@/components/ui/button";

import type {
    SeriesEpisode,
} from "@/core/iptv/series.types";

import {
    formatEpisodeLabel,
} from "../utils/episode-label";

interface SeriesDetailsActionsProps {
    episode: SeriesEpisode | null;

    trailerYoutubeId?: string | null;

    onPlay?: (
        episode: SeriesEpisode,
    ) => void | Promise<void>;
}

function isValidYoutubeId(
    value: string | null,
): value is string {
    return (
        value !== null &&
        /^[a-zA-Z0-9_-]{11}$/.test(value)
    );
}

export function SeriesDetailsActions({
    episode,

    trailerYoutubeId = null,

    onPlay,
}: SeriesDetailsActionsProps) {
    const [startingPlayback, setStartingPlayback] =
        useState(false);

    const [openingTrailer, setOpeningTrailer] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const playingRef = useRef(false);

    const trailerRef = useRef(false);

    const hasTrailer =
        isValidYoutubeId(trailerYoutubeId);

    async function handlePlay() {
        if (
            !episode ||
            !onPlay ||
            playingRef.current
        ) {
            return;
        }

        playingRef.current = true;

        setStartingPlayback(true);
        setError(null);

        try {
            await onPlay(episode);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : String(error),
            );
        } finally {
            playingRef.current = false;

            setStartingPlayback(false);
        }
    }

    async function handleTrailer() {
        if (
            !isValidYoutubeId(trailerYoutubeId) ||
            trailerRef.current
        ) {
            return;
        }

        trailerRef.current = true;

        setOpeningTrailer(true);
        setError(null);

        try {
            await openUrl(
                `https://www.youtube.com/watch?v=${trailerYoutubeId}`,
            );
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Impossible d'ouvrir la bande-annonce.",
            );
        } finally {
            trailerRef.current = false;

            setOpeningTrailer(false);
        }
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    size="lg"
                    disabled={
                        !episode ||
                        !onPlay ||
                        startingPlayback
                    }
                    onClick={() => {
                        void handlePlay();
                    }}
                    className="h-11 min-w-40 gap-2 px-5"
                >
                    {startingPlayback ? (
                        <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                        <Play className="size-5 fill-current" />
                    )}

                    {episode
                        ? `Regarder ${formatEpisodeLabel(episode)}`
                        : "Regarder"}
                </Button>

                {hasTrailer && (
                    <Button
                        variant="outline"
                        size="lg"
                        disabled={openingTrailer}
                        onClick={() => {
                            void handleTrailer();
                        }}
                        className="h-11 gap-2 px-5"
                    >
                        {openingTrailer ? (
                            <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                            <Clapperboard className="size-4" />
                        )}

                        Bande-annonce

                        <ExternalLink className="size-3.5 text-muted-foreground" />
                    </Button>
                )}
            </div>

            {error && (
                <p
                    role="alert"
                    className="text-sm text-destructive"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
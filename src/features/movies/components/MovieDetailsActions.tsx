import { useState } from "react";

import {
    Play,
    Clapperboard,
    LoaderCircle,
    ExternalLink,
} from "lucide-react";

import { openUrl } from "@tauri-apps/plugin-opener";

import { Button } from "@/components/ui/button";

interface MovieDetailsActionsProps {
    trailerYoutubeId?: string | null;

    onPlay?: () => void | Promise<void>;

    isPlaying?: boolean;
}

function isValidYoutubeId(
    value: string | null,
): value is string {
    return (
        value !== null &&
        /^[a-zA-Z0-9_-]{11}$/.test(value)
    );
}

export function MovieDetailsActions({
    trailerYoutubeId = null,

    onPlay,

    isPlaying = false,
}: MovieDetailsActionsProps) {
    const [openingTrailer, setOpeningTrailer] =
        useState(false);

    const [startingPlayback, setStartingPlayback] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const hasTrailer =
        isValidYoutubeId(trailerYoutubeId);

    async function handlePlay() {
        if (!onPlay || startingPlayback) {
            return;
        }

        setStartingPlayback(true);
        setError(null);

        try {
            await onPlay();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : String(error),
            );
        } finally {
            setStartingPlayback(false);
        }
    }

    async function handleTrailer() {
        if (
            !isValidYoutubeId(trailerYoutubeId) ||
            openingTrailer
        ) {
            return;
        }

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
            setOpeningTrailer(false);
        }
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    size="lg"
                    disabled={
                        !onPlay ||
                        startingPlayback ||
                        isPlaying
                    }
                    onClick={() => {
                        void handlePlay();
                    }}
                    className="h-11 min-w-36 gap-2 px-5"
                >
                    {startingPlayback || isPlaying ? (
                        <LoaderCircle className="size-5 animate-spin" />
                    ) : (
                        <Play className="size-5 fill-current" />
                    )}

                    Regarder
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
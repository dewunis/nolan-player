import { useState } from "react";

import {
    Clock,
    Film,
    Play,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type {
    SeriesEpisode,
} from "@/core/iptv/series.types";

import {
    formatEpisodeLabel,
    formatEpisodeDuration,
} from "../utils/episode-label";

interface EpisodeCardProps {
    episode: SeriesEpisode;

    selected?: boolean;

    onSelect: (episode: SeriesEpisode) => void;

    onPlay?: (episode: SeriesEpisode) => void;

    className?: string;
}

function EpisodeThumbnail({
    src,
}: {
    src: string | null;
}) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
                <Film className="size-10 opacity-40" />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
        />
    );
}

export function EpisodeCard({
    episode,
    selected = false,
    onSelect,
    onPlay,
    className,
}: EpisodeCardProps) {
    const label =
        formatEpisodeLabel(episode);

    const duration =
        formatEpisodeDuration(
            episode.durationSeconds,
        );

    return (
        <button
            type="button"
            aria-pressed={selected}
            aria-label={`${label} — ${episode.title}`}
            title={episode.title}
            onClick={() => {
                onSelect(episode);
                onPlay?.(episode);
            }}
            className={cn(
                "group flex w-full min-w-0 flex-col gap-3",
                "rounded-xl text-left outline-none",
                "focus-visible:ring-2 focus-visible:ring-ring",
                className,
            )}
        >
            <div
                className={cn(
                    "relative aspect-video w-full",
                    "overflow-hidden rounded-xl border bg-muted",
                    "transition-colors",
                    selected
                        ? "border-primary ring-2 ring-primary/40"
                        : "group-hover:border-primary/60",
                )}
            >
                <EpisodeThumbnail
                    key={episode.image ?? "fallback"}
                    src={episode.image}
                />

                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/70 to-transparent" />

                <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">
                    {label}
                </span>

                {duration && (
                    <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-xs text-white">
                        <Clock className="size-3" />

                        {duration}
                    </span>
                )}

                <div
                    className={cn(
                        "absolute inset-0 flex items-center justify-center",
                        "bg-black/25 opacity-0 transition-opacity",
                        "group-hover:opacity-100",
                        selected && "opacity-100",
                    )}
                >
                    <div className="flex size-11 items-center justify-center rounded-full bg-black/60 text-white">
                        <Play className="size-5 fill-current" />
                    </div>
                </div>
            </div>

            <div className="min-w-0 space-y-1.5 px-0.5">
                <h3
                    className={cn(
                        "line-clamp-2 text-sm font-semibold",
                        selected && "text-primary",
                    )}
                >
                    {episode.title}
                </h3>

                {episode.synopsis && (
                    <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {episode.synopsis}
                    </p>
                )}
            </div>
        </button>
    );
}

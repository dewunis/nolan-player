import { useRef } from "react";

import {
    ChevronLeft,
    ChevronRight,
    Clapperboard,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
    SeriesEpisode,
    SeriesSeason,
} from "@/core/iptv/series.types";

import { EpisodeCard } from "./EpisodeCard";
import { SeasonSelect } from "./SeasonSelect";

interface EpisodeListProps {
    seasons: SeriesSeason[];

    selectedSeasonNumber: number | null;

    episodes: SeriesEpisode[];

    selectedEpisodeId: number | null;

    onSelectSeason: (number: number) => void;

    onSelectEpisode: (episode: SeriesEpisode) => void;

    onPlayEpisode?: (episode: SeriesEpisode) => void;
}

export function EpisodeList({
    seasons,
    selectedSeasonNumber,
    episodes,
    selectedEpisodeId,
    onSelectSeason,
    onSelectEpisode,
    onPlayEpisode,
}: EpisodeListProps) {
    const scrollRef =
        useRef<HTMLDivElement>(null);

    function scroll(
        direction: "left" | "right",
    ) {
        const container = scrollRef.current;

        if (!container) {
            return;
        }

        const distance =
            container.clientWidth * 0.85;

        container.scrollBy({
            left:
                direction === "left"
                    ? -distance
                    : distance,

            behavior: "smooth",
        });
    }

    return (
        <section className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-semibold tracking-tight">
                        Épisodes
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        {episodes.length.toLocaleString("fr-FR")}{" "}
                        {episodes.length > 1
                            ? "épisodes disponibles"
                            : "épisode disponible"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <SeasonSelect
                        seasons={seasons}
                        value={selectedSeasonNumber}
                        onChange={onSelectSeason}
                    />

                    {episodes.length > 0 && (
                        <>
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Épisodes précédents"
                                onClick={() => scroll("left")}
                            >
                                <ChevronLeft className="size-5" />
                            </Button>

                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Épisodes suivants"
                                onClick={() => scroll("right")}
                            >
                                <ChevronRight className="size-5" />
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {episodes.length === 0 ? (
                <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
                    <Clapperboard className="size-9 text-muted-foreground/50" />

                    <div className="space-y-1">
                        <p className="text-sm font-medium">
                            Aucun épisode disponible
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Le fournisseur ne propose aucun épisode
                            pour cette saison.
                        </p>
                    </div>
                </div>
            ) : (
                <div
                    key={selectedSeasonNumber}
                    ref={scrollRef}
                    className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-4"
                >
                    {episodes.map((episode) => (
                        <div
                            key={episode.id}
                            className="w-60 shrink-0 snap-start xl:w-72"
                        >
                            <EpisodeCard
                                episode={episode}
                                selected={
                                    episode.id === selectedEpisodeId
                                }
                                onSelect={onSelectEpisode}
                                onPlay={onPlayEpisode}
                            />
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
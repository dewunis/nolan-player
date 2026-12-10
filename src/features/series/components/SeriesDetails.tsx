import { useEffect, useMemo, useRef } from "react";

import {
    AlertCircle,
    RefreshCw,
    Layers,
    Clapperboard,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites";
import { COMPLETION_RATIO, MIN_RESUME_POSITION_SECONDS, useLatestSeriesProgress, usePlaybackProgress } from "@/features/history";

import { Separator } from "@/components/ui/separator";

import {
    VodDetailsLayout,
    VodDetailsPoster,
    VodMetadata,
    VodCast,
} from "@/features/vod";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import type {
    SeriesDetails as SeriesDetailsData,
    SeriesEpisode,
} from "@/core/iptv/series.types";

import {
    useSeriesDetails,
} from "../hooks/useSeriesDetails";

import {
    useSeriesEpisodes,
} from "../hooks/useSeriesEpisodes";

import {
    SeriesDetailsSkeleton,
} from "./SeriesDetailsSkeleton";

import {
    SeriesDetailsActions,
} from "./SeriesDetailsActions";

import { EpisodeList } from "./EpisodeList";

interface SeriesDetailsProps {
    autoplay?: boolean;
    item: CatalogItem;

    onBack: () => void;

    onPlay?: (
        episode: SeriesEpisode,
        startPosition?: number,
    ) => void | Promise<void>;

    onData?: (series: SeriesDetailsData | null) => void;

    restoredEpisodeId?: number | null;
}

function SeriesInformation({
    series,
}: {
    series: SeriesDetailsData;
}) {
    const information = [
        {
            label: "Titre original",
            value: series.originalTitle,
        },
        {
            label: "Réalisateur",
            value: series.director,
        },
        {
            label: "Pays",
            value: series.country,
        },
        {
            label: "Date de sortie",
            value: series.releaseDate,
        },
        {
            label: "Nombre de saisons",
            value: String(series.seasons.length),
        },
        {
            label: "Nombre d'épisodes",
            value: String(series.totalEpisodes),
        },
    ].filter(
        (item) =>
            item.value !== null &&
            item.value.trim() !== "",
    );

    if (information.length === 0) {
        return null;
    }

    return (
        <section className="space-y-5">
            <h2 className="text-lg font-semibold">
                Informations complémentaires
            </h2>

            <dl className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-3">
                {information.map((item) => (
                    <div
                        key={item.label}
                        className="min-w-0 space-y-1.5"
                    >
                        <dt className="text-xs font-medium text-muted-foreground">
                            {item.label}
                        </dt>

                        <dd className="text-sm font-medium wrap-break-word">
                            {item.value}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

export function SeriesDetails({
    autoplay = false,
    item,
    onBack,
    onPlay,
    onData,
    restoredEpisodeId = null,
}: SeriesDetailsProps) {
    const detailsQuery =
        useSeriesDetails(item.id);

    const series =
        detailsQuery.series;
    const latestProgressQuery = useLatestSeriesProgress(item.id);
    const orderedEpisodes = useMemo(
        () =>
            series?.seasons
                .filter((season) => season.episodes.length > 0)
                .flatMap((season) => season.episodes) ?? [],
        [series],
    );
    const latestProgress = latestProgressQuery.progress;
    const latestEpisodeIndex = latestProgress
        ? orderedEpisodes.findIndex(
            (episode) => episode.id === latestProgress.mediaId,
        )
        : -1;
    const nextEpisodeAfterCompletion =
        latestEpisodeIndex >= 0
            ? orderedEpisodes[latestEpisodeIndex + 1]
            : undefined;
    const preferredEpisodeId =
        restoredEpisodeId ??
        (latestProgress?.completed
            ? nextEpisodeAfterCompletion?.id ?? latestProgress.mediaId
            : latestProgress?.mediaId ?? null);

    useEffect(() => {
        onData?.(series);
    }, [onData, series]);

    const selection =
        useSeriesEpisodes(series, preferredEpisodeId);
    const autoplayStarted = useRef(false);
    useEffect(() => {
        if (!autoplay || autoplayStarted.current || !series || latestProgressQuery.isPending || !onPlay) return;
        const episode = orderedEpisodes.find((candidate) => candidate.id === preferredEpisodeId)
            ?? series.seasons.find((season) => season.number > 0 && season.episodes.length > 0)?.episodes[0]
            ?? orderedEpisodes[0];
        if (!episode) return;
        autoplayStarted.current = true;
        const position = latestProgress?.mediaId === episode.id && !latestProgress.completed
            ? latestProgress.positionSeconds ?? 0 : 0;
        void onPlay(episode, position);
    }, [autoplay, series, latestProgressQuery.isPending, latestProgress, orderedEpisodes, preferredEpisodeId, onPlay]);
    const progressQuery = usePlaybackProgress("series", selection.selectedEpisode?.id ?? null);

    const title =
        series?.title ?? item.name;

    const poster =
        series?.poster ?? item.image;

    const backdrop =
        series?.backdrops[0] ?? null;

    const rating =
        series?.rating ?? item.rating;

    const isInitialLoading =
        detailsQuery.isPending &&
        detailsQuery.isFetching &&
        series === null;

    function handleSelectEpisode(
        episode: SeriesEpisode,
    ) {
        selection.selectEpisode(episode.id);
    }

    async function handlePlayEpisode(episode: SeriesEpisode, startPosition = 0) {
        if (!onPlay) {
            return;
        }

        selection.selectEpisode(episode.id);

        await onPlay(episode, startPosition);
    }

    const [episodePlayError, setEpisodePlayError] =
        useEpisodePlayError();

    if (isInitialLoading) {
        return (
            <VodDetailsLayout
                backdrop={null}
                backLabel="Retour aux séries"
                onBack={onBack}
            >
                <SeriesDetailsSkeleton item={item} />
            </VodDetailsLayout>
        );
    }

    return (
        <VodDetailsLayout
            backdrop={backdrop}
            backLabel="Retour aux séries"
            onBack={onBack}
        >
            {/* Series presentation */}
            <section className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-8 xl:grid-cols-[260px_minmax(0,1fr)]">
                <VodDetailsPoster
                    src={poster}
                    title={title}
                />

                <div className="flex min-w-0 flex-col gap-5 py-2">
                    <div className="space-y-3">
                        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                            Série TV
                        </span>

                        <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word xl:text-4xl">
                            {title}
                        </h1>

                        <FavoriteButton mediaType="series" mediaId={item.id} />

                        {series?.originalTitle &&
                            series.originalTitle !== title && (
                                <p className="text-sm text-muted-foreground">
                                    {series.originalTitle}
                                </p>
                            )}
                    </div>

                    {/* General metadata */}
                    <VodMetadata
                        year={series?.year}
                        rating={rating}
                        genres={series?.genres ?? []}
                    />

                    {/* Seasons and episodes metadata */}
                    {series && (
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Layers className="size-4" />

                                <span>
                                    {selection.totalSeasons}{" "}
                                    {selection.totalSeasons > 1
                                        ? "saisons"
                                        : "saison"}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <Clapperboard className="size-4" />

                                <span>
                                    {selection.totalEpisodes}{" "}
                                    {selection.totalEpisodes > 1
                                        ? "épisodes"
                                        : "épisode"}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Synopsis */}
                    {series?.synopsis && (
                        <div className="max-w-3xl space-y-2">
                            <h2 className="text-sm font-semibold">
                                Synopsis
                            </h2>

                            <p className="text-sm leading-7 whitespace-pre-line text-muted-foreground">
                                {series.synopsis}
                            </p>
                        </div>
                    )}

                    {/* Director */}
                    {series?.director && (
                        <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">
                                Réalisation
                            </p>

                            <p className="text-sm font-medium">
                                {series.director}
                            </p>
                        </div>
                    )}

                    {/* Main actions */}
                    <div className="pt-2">
                        {progressQuery.progress && !progressQuery.progress.completed && progressQuery.progress.positionSeconds !== null && progressQuery.progress.durationSeconds !== null && progressQuery.progress.positionSeconds >= MIN_RESUME_POSITION_SECONDS && progressQuery.progress.positionSeconds < progressQuery.progress.durationSeconds * COMPLETION_RATIO && (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                <Button size="lg" onClick={() => selection.selectedEpisode && void handlePlayEpisode(selection.selectedEpisode, progressQuery.progress?.positionSeconds ?? 0)}>Reprendre à {formatPosition(progressQuery.progress.positionSeconds)}</Button>
                                <Button variant="outline" size="lg" onClick={() => selection.selectedEpisode && void handlePlayEpisode(selection.selectedEpisode, 0)}>Regarder depuis le début</Button>
                            </div>
                        )}
                        <SeriesDetailsActions
                            episode={selection.selectedEpisode}
                            trailerYoutubeId={
                                series?.trailerYoutubeId
                            }
                            onPlay={
                                onPlay
                                    ? handlePlayEpisode
                                    : undefined
                            }
                        />
                    </div>

                    {/* Remote metadata error */}
                    {detailsQuery.isError && (
                        <div
                            role="alert"
                            className="space-y-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4"
                        >
                            <div className="flex items-start gap-3">
                                <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />

                                <div className="min-w-0 space-y-1">
                                    <p className="text-sm font-medium">
                                        Informations détaillées indisponibles
                                    </p>

                                    <p className="text-sm text-muted-foreground">
                                        {detailsQuery.error?.message ??
                                            "Impossible de récupérer les informations de la série."}
                                    </p>
                                </div>
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={detailsQuery.isFetching}
                                onClick={() => {
                                    void detailsQuery.refetch();
                                }}
                            >
                                <RefreshCw
                                    className={
                                        detailsQuery.isFetching
                                            ? "size-4 animate-spin"
                                            : "size-4"
                                    }
                                />

                                Réessayer
                            </Button>
                        </div>
                    )}
                </div>
            </section>

            {/* Episodes */}
            {series && (
                <>
                    <Separator />

                    <EpisodeList
                        seasons={selection.seasons}
                        selectedSeasonNumber={
                            selection.selectedSeasonNumber
                        }
                        episodes={selection.episodes}
                        selectedEpisodeId={
                            selection.selectedEpisodeId
                        }
                        onSelectSeason={
                            selection.selectSeason
                        }
                        onSelectEpisode={
                            handleSelectEpisode
                        }
                        onPlayEpisode={
                            onPlay
                                ? (episode) => {
                                    setEpisodePlayError(null);

                                    void handlePlayEpisode(
                                        episode,
                                    ).catch((error) => {
                                        setEpisodePlayError(
                                            error instanceof Error
                                                ? error.message
                                                : String(error),
                                        );
                                    });
                                }
                                : undefined
                        }
                    />

                    {episodePlayError && (
                        <p
                            role="alert"
                            className="text-sm text-destructive"
                        >
                            {episodePlayError}
                        </p>
                    )}
                </>
            )}

            {/* Cast */}
            {series && series.cast.length > 0 && (
                <>
                    <Separator />

                    <VodCast actors={series.cast} />
                </>
            )}

            {/* Additional information */}
            {series && (
                <>
                    <Separator />

                    <SeriesInformation series={series} />
                </>
            )}
        </VodDetailsLayout>
    );
}

function formatPosition(value: number) {
    const total = Math.max(0, Math.floor(value));
    const minutes = Math.floor(total / 60);
    return `${Math.floor(minutes / 60) > 0 ? `${Math.floor(minutes / 60)}:` : ""}${String(minutes % 60).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

import { useState } from "react";

function useEpisodePlayError() {
    return useState<string | null>(null);
} 

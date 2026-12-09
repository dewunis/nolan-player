import {
    AlertCircle,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites";

import { Separator } from "@/components/ui/separator";

import {
    VodDetailsLayout,
    VodDetailsPoster,
    VodMetadata,
    VodCast,
} from "@/features/vod";

import type { CatalogItem } from "@/core/iptv/catalog.types";

import type {
    MovieDetails as MovieDetailsData,
} from "@/core/iptv/movie.types";

import { useMovieDetails } from "../hooks/useMovieDetails";
import { COMPLETION_RATIO, MIN_RESUME_POSITION_SECONDS, usePlaybackProgress } from "@/features/history";

import { MovieDetailsSkeleton } from "./MovieDetailsSkeleton";

import { MovieDetailsActions } from "./MovieDetailsActions";

interface MovieDetailsProps {
    item: CatalogItem;

    onBack: () => void;

    onPlay?: (item: CatalogItem, startPosition?: number) => void | Promise<void>;
}

interface MovieInformationProps {
    movie: MovieDetailsData;
}

interface InformationItem {
    label: string;
    value: string | null;
}

function MovieInformation({
    movie,
}: MovieInformationProps) {
    const information: InformationItem[] = [
        {
            label: "Titre original",
            value: movie.originalTitle,
        },
        {
            label: "Réalisateur",
            value: movie.director,
        },
        {
            label: "Pays",
            value: movie.country,
        },
        {
            label: "Date de sortie",
            value: movie.releaseDate,
        },
        {
            label: "Format vidéo",
            value:
                movie.containerExtension?.toUpperCase() ??
                null,
        },
    ];

    const availableInformation =
        information.filter(
            (item) =>
                item.value !== null &&
                item.value.trim() !== "",
        );

    if (availableInformation.length === 0) {
        return null;
    }

    return (
        <section className="space-y-5">
            <h2 className="text-lg font-semibold">
                Informations complémentaires
            </h2>

            <dl className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-3">
                {availableInformation.map((item) => (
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

export function MovieDetails({
    item,
    onBack,
    onPlay,
}: MovieDetailsProps) {
    const detailsQuery = useMovieDetails(item.id);

    const movie = detailsQuery.movie;
    const progressQuery = usePlaybackProgress("movie", item.id);

    const title =
        movie?.title ?? item.name;

    const poster =
        movie?.poster ?? item.image;

    const backdrop =
        movie?.backdrops[0] ?? null;

    const rating =
        movie?.rating ?? item.rating;

    const isInitialLoading =
        detailsQuery.isPending &&
        detailsQuery.isFetching &&
        movie === null;

    if (isInitialLoading) {
        return (
            <VodDetailsLayout
                backdrop={null}
                backLabel="Retour aux films"
                onBack={onBack}
            >
                <MovieDetailsSkeleton item={item} />
            </VodDetailsLayout>
        );
    }

    return (
        <VodDetailsLayout
            backdrop={backdrop}
            backLabel="Retour aux films"
            onBack={onBack}
        >
            <section className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-8 xl:grid-cols-[260px_minmax(0,1fr)]">
                {/* Movie poster */}
                <div className="min-w-0">
                    <VodDetailsPoster
                        src={poster}
                        title={title}
                    />
                </div>

                {/* Movie details */}
                <div className="flex min-w-0 flex-col gap-5 py-2">
                    <div className="space-y-3">
                        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                            Film
                        </span>

                        <h1 className="text-3xl leading-tight font-bold tracking-tight wrap-break-word xl:text-4xl">
                            {title}
                        </h1>

                        <FavoriteButton mediaType="movie" mediaId={item.id} />

                        {movie?.originalTitle &&
                            movie.originalTitle !== title && (
                                <p className="text-sm text-muted-foreground">
                                    {movie.originalTitle}
                                </p>
                            )}
                    </div>

                    <VodMetadata
                        year={movie?.year}
                        rating={rating}
                        durationSeconds={movie?.durationSeconds}
                        genres={movie?.genres ?? []}
                    />

                    {/* Synopsis */}
                    {movie?.synopsis && (
                        <div className="max-w-3xl space-y-2">
                            <h2 className="text-sm font-semibold">
                                Synopsis
                            </h2>

                            <p className="text-sm leading-7 whitespace-pre-line text-muted-foreground">
                                {movie.synopsis}
                            </p>
                        </div>
                    )}

                    {/* Director */}
                    {movie?.director && (
                        <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">
                                Réalisation
                            </p>

                            <p className="text-sm font-medium">
                                {movie.director}
                            </p>
                        </div>
                    )}

                    {/* Playback and trailer */}
                    <div className="pt-2">
                        {progressQuery.progress && !progressQuery.progress.completed && progressQuery.progress.positionSeconds !== null && progressQuery.progress.durationSeconds !== null && progressQuery.progress.positionSeconds >= MIN_RESUME_POSITION_SECONDS && progressQuery.progress.positionSeconds < progressQuery.progress.durationSeconds * COMPLETION_RATIO && (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                <Button size="lg" onClick={() => onPlay?.(item, progressQuery.progress?.positionSeconds ?? 0)}>
                                    Reprendre à {formatPosition(progressQuery.progress.positionSeconds)}
                                </Button>
                                <Button variant="outline" size="lg" onClick={() => onPlay?.(item, 0)}>
                                    Regarder depuis le début
                                </Button>
                            </div>
                        )}
                        <MovieDetailsActions
                            trailerYoutubeId={
                                movie?.trailerYoutubeId
                            }
                            onPlay={
                                onPlay
                                    ? () => onPlay(item)
                                    : undefined
                            }
                        />
                    </div>

                    {/* Metadata retrieval error */}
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
                                        {
                                            detailsQuery.error?.message ??
                                            "Impossible de récupérer les informations du film."
                                        }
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

            {/* Movie cast */}
            {movie && movie.cast.length > 0 && (
                <>
                    <Separator />

                    <VodCast actors={movie.cast} />
                </>
            )}

            {/* Additional information */}
            {movie && (
                <>
                    <Separator />

                    <MovieInformation movie={movie} />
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

import {
    CalendarDays,
    Clock,
    Star,
} from "lucide-react";

interface VodMetadataProps {
    year?: number | null;

    rating?: number | null;

    durationSeconds?: number | null;

    genres?: string[];
}

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);

    const hours = Math.floor(minutes / 60);

    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${minutes} min`;
    }

    if (remainingMinutes === 0) {
        return `${hours} h`;
    }

    return `${hours} h ${remainingMinutes} min`;
}

export function VodMetadata({
    year = null,

    rating = null,

    durationSeconds = null,

    genres = [],
}: VodMetadataProps) {
    const hasRating =
        rating !== null &&
        Number.isFinite(rating) &&
        rating > 0 &&
        rating <= 10;

    const hasDuration =
        durationSeconds !== null &&
        Number.isFinite(durationSeconds) &&
        durationSeconds >= 60;

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
            {hasRating && (
                <div className="flex items-center gap-1.5">
                    <Star className="size-4 fill-amber-400 text-amber-400" />

                    <span className="font-medium text-foreground tabular-nums">
                        {rating.toFixed(1)}
                    </span>

                    <span>/ 10</span>
                </div>
            )}

            {year !== null && (
                <div className="flex items-center gap-1.5">
                    <CalendarDays className="size-4" />

                    <span>{year}</span>
                </div>
            )}

            {hasDuration && (
                <div className="flex items-center gap-1.5">
                    <Clock className="size-4" />

                    <span>
                        {formatDuration(durationSeconds)}
                    </span>
                </div>
            )}

            {genres.length > 0 && (
                <span>{genres.join(" · ")}</span>
            )}
        </div>
    );
}
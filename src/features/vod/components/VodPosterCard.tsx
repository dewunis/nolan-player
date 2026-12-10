import { useState } from "react";

import { Film, Play, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { FavoriteButton } from "@/features/favorites";
import { HistoryRemoveButton } from "@/features/history";

import type { CatalogItem } from "@/core/iptv/catalog.types";

export interface VodPosterCardProps {
    item: CatalogItem;
    selected?: boolean;
    onSelect: (item: CatalogItem) => void;
    className?: string;
    mediaType?: "movie" | "series";
    showHistoryAction?: boolean;
}

interface PosterImageProps {
    src: string | null;
    title: string;
}

function PosterImage({
    src,
    title,
}: PosterImageProps) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted p-4 text-muted-foreground">
                <Film className="size-10 opacity-40" />

                <span className="line-clamp-2 text-center text-xs">
                    {title}
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={title}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
    );
}

export function VodPosterCard({
    item,
    selected = false,
    onSelect,
    className,
    mediaType,
    showHistoryAction = false,
}: VodPosterCardProps) {
    const rating =
        item.rating !== null &&
            item.rating !== undefined &&
            String(item.rating).trim() !== ""
            ? Number(item.rating)
            : null;

    const hasRating =
        rating !== null &&
        Number.isFinite(rating) &&
        rating > 0 &&
        rating <= 10;

    return (
        <div className={cn("group relative flex w-full min-w-0 flex-col gap-2 rounded-xl text-left", className)}>
            <div
                className={cn(
                    "relative aspect-[2/3] w-full overflow-hidden rounded-xl border bg-card",
                    "transition-colors",
                    selected
                        ? "border-primary ring-2 ring-primary"
                        : "border-border group-hover:border-primary/60",
                )}
            >
                <button type="button" aria-label={item.name} aria-pressed={selected} onClick={() => onSelect(item)} className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <PosterImage
                    key={JSON.stringify([item.id, item.image])}
                    src={item.image}
                    title={item.name}
                /></button>

                {mediaType && <FavoriteButton mediaType={mediaType} mediaId={item.id} className="absolute top-2 right-2 z-10 bg-background/80" />}
                {showHistoryAction && mediaType && <HistoryRemoveButton mediaType={mediaType} mediaId={item.id} className="absolute right-2 bottom-2 z-10 bg-background/80" />}

                {hasRating && (
                    <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">
                        <Star className="size-3 fill-amber-400 text-amber-400" />

                        <span className="tabular-nums">
                            {rating.toFixed(1)}
                        </span>
                    </div>
                )}

                <div
                    className={cn(
                        "pointer-events-none absolute inset-0 flex items-center justify-center",
                        "bg-black/30 opacity-0 transition-opacity duration-200",
                        "group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                >
                    <div className="flex size-12 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md">
                        <Play className="ml-0.5 size-5 fill-current" />
                    </div>
                </div>
            </div>

            <div className="min-w-0 px-0.5">
                <p
                    title={item.name}
                    className="line-clamp-2 min-h-10 text-sm leading-5 font-medium"
                >
                    {item.name}
                </p>
                {item.durationSeconds && item.durationSeconds > 0 && item.positionSeconds !== null && item.positionSeconds > 0 && <div className="absolute inset-x-0 bottom-0 h-1 bg-muted/60"><div className={cn("h-full bg-primary", item.completed && "bg-primary/60")} style={{ width: `${Math.min(100, Math.max(0, item.positionSeconds / item.durationSeconds * 100))}%` }} /></div>}
            </div>
        </div>
    );
}

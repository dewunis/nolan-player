import { Skeleton } from "@/components/ui/skeleton";

import {
    VodDetailsPoster,
} from "@/features/vod";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

interface SeriesDetailsSkeletonProps {
    item: CatalogItem;
}

export function SeriesDetailsSkeleton({
    item,
}: SeriesDetailsSkeletonProps) {
    return (
        <div
            className="space-y-8"
            aria-busy="true"
            aria-label="Chargement des informations de la série"
        >
            <section className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-8 xl:grid-cols-[260px_minmax(0,1fr)]">
                <VodDetailsPoster
                    src={item.image}
                    title={item.name}
                />

                <div className="min-w-0 space-y-6 py-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                        Série TV
                    </span>

                    <h1 className="text-3xl font-bold tracking-tight">
                        {item.name}
                    </h1>

                    <div className="flex flex-wrap gap-4">
                        <Skeleton className="h-5 w-16" />

                        <Skeleton className="h-5 w-20" />

                        <Skeleton className="h-5 w-24" />
                    </div>

                    <div className="max-w-3xl space-y-3">
                        <Skeleton className="h-4 w-full" />

                        <Skeleton className="h-4 w-full" />

                        <Skeleton className="h-4 w-5/6" />

                        <Skeleton className="h-4 w-2/3" />
                    </div>

                    <div className="space-y-2">
                        <Skeleton className="h-3 w-20" />

                        <Skeleton className="h-5 w-40" />
                    </div>

                    <div className="flex gap-3">
                        <Skeleton className="h-11 w-48" />

                        <Skeleton className="h-11 w-40" />
                    </div>
                </div>
            </section>

            <section className="min-w-0 space-y-5">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">
                        Épisodes
                    </h2>

                    <Skeleton className="h-10 w-44" />
                </div>

                <div className="flex gap-4 overflow-hidden">
                    {Array.from(
                        { length: 5 },
                        (_, index) => (
                            <div
                                key={index}
                                className="w-60 shrink-0 space-y-3 xl:w-72"
                            >
                                <Skeleton className="aspect-video w-full rounded-xl" />

                                <Skeleton className="h-4 w-3/4" />

                                <Skeleton className="h-3 w-full" />

                                <Skeleton className="h-3 w-2/3" />
                            </div>
                        ),
                    )}
                </div>
            </section>
        </div>
    );
}
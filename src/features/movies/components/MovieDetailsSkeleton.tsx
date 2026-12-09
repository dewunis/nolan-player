import { Skeleton } from "@/components/ui/skeleton";

import { VodDetailsPoster } from "@/features/vod";

import type { CatalogItem } from "@/core/iptv/catalog.types";

interface MovieDetailsSkeletonProps {
    item: CatalogItem;
}

export function MovieDetailsSkeleton({
    item,
}: MovieDetailsSkeletonProps) {
    return (
        <div
            className="space-y-10"
            aria-busy="true"
            aria-label="Chargement des informations du film"
        >
            <section className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-8 xl:grid-cols-[260px_minmax(0,1fr)]">
                <VodDetailsPoster
                    src={item.image}
                    title={item.name}
                />

                <div className="min-w-0 space-y-6 py-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
                        Film
                    </span>

                    <h1 className="text-3xl font-bold tracking-tight">
                        {item.name}
                    </h1>

                    <div className="flex flex-wrap gap-4">
                        <Skeleton className="h-5 w-16" />

                        <Skeleton className="h-5 w-20" />

                        <Skeleton className="h-5 w-28" />
                    </div>

                    <div className="max-w-3xl space-y-3">
                        <Skeleton className="h-4 w-full" />

                        <Skeleton className="h-4 w-full" />

                        <Skeleton className="h-4 w-5/6" />

                        <Skeleton className="h-4 w-2/3" />
                    </div>

                    <div className="space-y-2">
                        <Skeleton className="h-3 w-24" />

                        <Skeleton className="h-5 w-40" />
                    </div>

                    <div className="flex gap-3">
                        <Skeleton className="h-11 w-36" />

                        <Skeleton className="h-11 w-40" />
                    </div>
                </div>
            </section>

            <section className="space-y-4">
                <h2 className="text-lg font-semibold">
                    Distribution
                </h2>

                <div className="flex gap-5 overflow-hidden">
                    {Array.from({ length: 6 }, (_, index) => (
                        <div
                            key={index}
                            className="flex w-28 shrink-0 flex-col items-center gap-3"
                        >
                            <Skeleton className="size-20 rounded-full" />

                            <Skeleton className="h-4 w-24" />

                            <Skeleton className="h-3 w-16" />
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
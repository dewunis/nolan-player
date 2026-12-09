import {
    useEffect,
    useRef,
} from "react";

import { useVirtualizer } from "@tanstack/react-virtual";

import {
    AlertCircle,
    Film,
    LoaderCircle,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { CatalogItem } from "@/core/iptv/catalog.types";

import { useVodGridLayout } from "../hooks/useVodGridLayout";

import {
    VOD_GRID_GAP,
    VOD_GRID_PADDING,
    VOD_GRID_OVERSCAN,
    VOD_GRID_LOAD_MORE_THRESHOLD,
} from "../constants/grid";

import { VodPosterCard } from "./VodPosterCard";
import { VodGridSkeleton } from "./VodGridSkeleton";

interface VodGridProps {
    items: CatalogItem[];

    isLoading?: boolean;

    isFetchingNextPage?: boolean;

    hasNextPage?: boolean;

    error?: string | null;

    selectedItemId?: CatalogItem["id"] | null;

    emptyTitle?: string;

    emptyDescription?: string;

    onSelect: (item: CatalogItem) => void;

    mediaType: "movie" | "series";

    showHistoryAction?: boolean;

    loadMore: () => void | Promise<unknown>;

    onRetry?: () => void | Promise<unknown>;
}

export function VodGrid({
    items,

    isLoading = false,

    isFetchingNextPage = false,

    hasNextPage = false,

    error = null,

    selectedItemId = null,

    emptyTitle = "Aucun contenu disponible",

    emptyDescription =
    "Essaie une autre catégorie ou modifie ta recherche.",

    onSelect,
    mediaType,
    showHistoryAction = false,

    loadMore,

    onRetry,
}: VodGridProps) {
    const {
        containerRef,
        columns,
        rowHeight,
        isMeasured,
    } = useVodGridLayout();

    const loadingMoreRef = useRef(false);

    const rowCount = Math.ceil(
        items.length / columns,
    );

    const virtualizer = useVirtualizer({
        count: rowCount,

        getScrollElement: () => containerRef.current,

        estimateSize: () => rowHeight,

        overscan: VOD_GRID_OVERSCAN,

        paddingStart: VOD_GRID_PADDING,

        paddingEnd: VOD_GRID_PADDING,
    });

    const virtualRows = virtualizer.getVirtualItems();

    const lastVirtualRow =
        virtualRows[virtualRows.length - 1];

    const lastVirtualRowIndex =
        lastVirtualRow?.index ?? -1;

    useEffect(() => {
        virtualizer.measure();
    }, [columns, rowHeight, virtualizer]);

    useEffect(() => {
        if (
            !isMeasured ||
            isLoading ||
            isFetchingNextPage ||
            !hasNextPage ||
            error ||
            loadingMoreRef.current ||
            rowCount === 0 ||
            lastVirtualRowIndex < 0
        ) {
            return;
        }

        const shouldLoadMore =
            lastVirtualRowIndex >=
            rowCount - 1 - VOD_GRID_LOAD_MORE_THRESHOLD;

        if (!shouldLoadMore) {
            return;
        }

        loadingMoreRef.current = true;

        void Promise.resolve()
            .then(() => loadMore())
            .catch((error) => {
                console.error("[VodGrid] Pagination failed:", error);
            })
            .finally(() => {
                loadingMoreRef.current = false;
            });
    }, [
        isMeasured,
        isLoading,
        isFetchingNextPage,
        hasNextPage,
        error,
        rowCount,
        lastVirtualRowIndex,
        loadMore,
    ]);

    function renderInitialError() {
        return (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
                <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <AlertCircle className="size-7" />
                </div>

                <div className="max-w-sm space-y-2">
                    <h3 className="font-semibold">
                        Impossible de charger le catalogue
                    </h3>

                    <p className="text-sm text-muted-foreground">
                        {error}
                    </p>
                </div>

                {onRetry && (
                    <Button
                        variant="outline"
                        onClick={() => {
                            void onRetry();
                        }}
                    >
                        <RefreshCw className="size-4" />

                        Réessayer
                    </Button>
                )}
            </div>
        );
    }

    function renderEmptyState() {
        return (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
                <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Film className="size-8" />
                </div>

                <div className="max-w-sm space-y-2">
                    <h3 className="font-semibold">
                        {emptyTitle}
                    </h3>

                    <p className="text-sm text-muted-foreground">
                        {emptyDescription}
                    </p>
                </div>
            </div>
        );
    }

    function renderGrid() {
        return (
            <>
                <div
                    className="relative w-full"
                    style={{
                        height: virtualizer.getTotalSize(),
                    }}
                >
                    {virtualRows.map((virtualRow) => {
                        const startIndex =
                            virtualRow.index * columns;

                        const rowItems = items.slice(
                            startIndex,
                            startIndex + columns,
                        );

                        return (
                            <div
                                key={virtualRow.key}
                                data-index={virtualRow.index}
                                ref={virtualizer.measureElement}
                                className="absolute top-0 left-0 w-full"
                                style={{
                                    transform: `translateY(${virtualRow.start}px)`,

                                    paddingLeft: VOD_GRID_PADDING,

                                    paddingRight: VOD_GRID_PADDING,

                                    paddingBottom: VOD_GRID_GAP,
                                }}
                            >
                                <div
                                    className="grid"
                                    style={{
                                        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,

                                        gap: VOD_GRID_GAP,
                                    }}
                                >
                                    {rowItems.map((item) => (
                                        <VodPosterCard
                                            key={item.id}
                                            item={item}
                                            selected={selectedItemId === item.id}
                                            onSelect={onSelect}
                                            mediaType={mediaType}
                                            showHistoryAction={showHistoryAction}
                                        />
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {isFetchingNextPage && (
                    <div
                        role="status"
                        className="flex items-center justify-center gap-2 px-5 pb-5 text-sm text-muted-foreground"
                    >
                        <LoaderCircle className="size-4 animate-spin" />

                        Chargement...
                    </div>
                )}

                {error && (
                    <div className="flex flex-col items-center gap-3 px-5 pb-5 text-center">
                        <p className="text-sm text-destructive">
                            {error}
                        </p>

                        {onRetry && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    void onRetry();
                                }}
                            >
                                <RefreshCw className="size-4" />

                                Réessayer
                            </Button>
                        )}
                    </div>
                )}
            </>
        );
    }

    return (
        <div
            ref={containerRef}
            className="h-full min-h-0 w-full overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
        >
            {isLoading && items.length === 0
                ? (
                    <VodGridSkeleton columns={columns} />
                )
                : error && items.length === 0
                    ? renderInitialError()
                    : items.length === 0
                        ? renderEmptyState()
                        : renderGrid()}
        </div>
    );
}

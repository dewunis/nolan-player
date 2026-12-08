import {
    useEffect,
    useRef,
    useCallback,
    type ReactNode,
} from "react";

import { useVirtualizer } from "@tanstack/react-virtual";

import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type VirtualListProps<T> = {
    items: T[];
    itemHeight: number;
    renderItem: (item: T, index: number) => ReactNode;
    getItemKey: (item: T) => string | number;
    overscan?: number;
    className?: string;

    hasMore?: boolean;
    isLoadingMore?: boolean;
    onLoadMore?: () => void;
    loadMoreThreshold?: number;

    footer?: ReactNode;
};

function VirtualList<T>({
    items,
    itemHeight,
    renderItem,
    getItemKey,
    overscan = 8,
    className,

    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    loadMoreThreshold = 5,

    footer,
}: VirtualListProps<T>) {
    const containerRef = useRef<HTMLDivElement>(null);

    const getScrollElement = useCallback(() => {
        return containerRef.current
            ?.querySelector<HTMLElement>(
                '[data-slot="scroll-area-viewport"]'
            ) ?? null;
    }, []);

    const virtualizer = useVirtualizer({
        count: items.length,

        getScrollElement,

        estimateSize: () => itemHeight,

        overscan,

        getItemKey: (index) =>
            getItemKey(items[index]),
    });

    const virtualItems = virtualizer.getVirtualItems();

    const lastVirtualItem =
        virtualItems[virtualItems.length - 1];

    const lastIndex = lastVirtualItem?.index ?? -1;

    useEffect(() => {
        if (
            lastIndex < 0 ||
            !hasMore ||
            isLoadingMore ||
            !onLoadMore
        ) {
            return;
        }

        const isNearEnd =
            lastIndex >=
            items.length - 1 - loadMoreThreshold;

        if (isNearEnd) {
            onLoadMore();
        }
    }, [
        lastIndex,
        items.length,
        hasMore,
        isLoadingMore,
        onLoadMore,
        loadMoreThreshold,
    ]);

    return (
        <div
            ref={containerRef}
            className={cn(
                "min-h-0 min-w-0 flex-1 overflow-hidden",
                className
            )}
        >
            <ScrollArea className="h-full w-full">
                <div
                    className="relative w-full"
                    style={{
                        height: virtualizer.getTotalSize(),
                    }}
                >
                    {virtualItems.map((virtualItem) => {
                        const item = items[virtualItem.index];

                        return (
                            <div
                                key={virtualItem.key}
                                className="
                                    absolute left-0 top-0
                                    w-full
                                "
                                style={{
                                    height: virtualItem.size,
                                    transform: `translateY(${virtualItem.start}px)`,
                                }}
                            >
                                {renderItem(
                                    item,
                                    virtualItem.index
                                )}
                            </div>
                        );
                    })}
                </div>

                {footer}
            </ScrollArea>
        </div>
    );
}

export { VirtualList };
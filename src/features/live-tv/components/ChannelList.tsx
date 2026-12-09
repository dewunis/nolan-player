import {
    Tv,
    LoaderCircle,
    SearchX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
} from "@/components/ui/empty";

import { Icon } from "@/components/common/Icon";
import { VirtualList } from "@/components/common/VirtualList";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import { ChannelListItem } from "./ChannelListItem";

type ChannelListProps = {
    channels: CatalogItem[];
    total: number;
    selectedChannelId: number | null;
    onSelect: (channel: CatalogItem) => void;
    showHistoryAction?: boolean;

    isLoading: boolean;
    isFetchingNextPage: boolean;
    hasNextPage: boolean;
    loadMore: () => void;

    error?: Error | null;
    onRetry?: () => void;
};

function ChannelList({
    channels,
    total,
    selectedChannelId,
    onSelect,
    showHistoryAction = false,

    isLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMore,

    error,
    onRetry,
}: ChannelListProps) {
    const footer = error ? (
        <div
            role="alert"
            className="
                mx-3 my-4 space-y-3
                rounded-lg bg-destructive/10 p-3
            "
        >
            <p className="text-sm text-destructive">
                {error.message}
            </p>

            <Button
                variant="outline"
                className="w-full"
                onClick={onRetry}
            >
                Réessayer
            </Button>
        </div>
    ) : isFetchingNextPage ? (
        <div className="
            flex items-center justify-center
            gap-2 py-6
            text-sm text-muted-foreground
        ">
            <Icon
                icon={LoaderCircle}
                className="size-4 animate-spin"
            />

            Chargement...
        </div>
    ) : hasNextPage ? (
        <div className="px-3 py-3">
            <Button
                variant="ghost"
                className="w-full text-muted-foreground"
                onClick={loadMore}
            >
                Charger plus
            </Button>
        </div>
    ) : channels.length > 0 ? (
        <p className="
            py-6 text-center
            text-xs text-muted-foreground
        ">
            Toutes les chaînes ont été chargées.
        </p>
    ) : null;

    return (
        <section className="
            flex h-full min-h-0 min-w-0
            flex-col border-r
        ">
            <div className="shrink-0 space-y-1 p-4">
                <h2 className="text-lg font-semibold">
                    Chaînes
                </h2>

                <p className="text-sm text-muted-foreground">
                    {total.toLocaleString("fr-FR")} résultats
                </p>
            </div>

            {isLoading ? (
                <div className="
                    min-h-0 flex-1 space-y-1
                    overflow-hidden px-3
                ">
                    {Array.from({ length: 8 }).map(
                        (_, index) => (
                            <div
                                key={index}
                                className="
                                    flex h-16 items-center
                                    gap-3 p-2
                                "
                            >
                                <Skeleton className="
                                    size-12 shrink-0
                                    rounded-lg
                                " />

                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-3 w-1/3" />
                                </div>
                            </div>
                        )
                    )}
                </div>
            ) : channels.length === 0 ? (
                <div className="
                    flex min-h-0 flex-1
                    flex-col justify-center
                ">
                    {error ? footer : (
                        <Empty>
                            <EmptyHeader>
                                <EmptyMedia variant="icon">
                                    <Icon className="size-6" icon={SearchX} />
                                </EmptyMedia>

                                <EmptyTitle>
                                    Aucune chaîne
                                </EmptyTitle>

                                <EmptyDescription>
                                    Aucun résultat disponible.
                                </EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    )}
                </div>
            ) : (
                <VirtualList
                    items={channels}
                    itemHeight={68}
                    overscan={8}
                    getItemKey={(channel) => channel.id}

                    hasMore={hasNextPage && !error}
                    isLoadingMore={isFetchingNextPage}
                    onLoadMore={loadMore}
                    loadMoreThreshold={5}

                    renderItem={(channel) => (
                        <div className="h-full px-3 pb-1">
                            <ChannelListItem
                                channel={channel}
                                selected={
                                    selectedChannelId === channel.id
                                }
                                onSelect={onSelect}
                                showHistoryAction={showHistoryAction}
                            />
                        </div>
                    )}

                    footer={footer}
                />
            )}

            <div className="
                flex shrink-0 items-center
                gap-2 border-t p-4
                text-xs text-muted-foreground
            ">
                <Icon
                    icon={Tv}
                    className="size-4"
                />

                {channels.length.toLocaleString("fr-FR")}
                {" / "}
                {total.toLocaleString("fr-FR")} chaînes
            </div>
        </section>
    );
}

export { ChannelList };

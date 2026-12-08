import {
    Tv,
    LoaderCircle,
    SearchX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
} from "@/components/ui/empty";

import { Icon } from "@/components/common/Icon";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import { ChannelListItem } from "./ChannelListItem";

type ChannelListProps = {
    channels: CatalogItem[];
    total: number;
    selectedChannelId: number | null;
    onSelect: (channel: CatalogItem) => void;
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
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMore,
    error,
    onRetry,
}: ChannelListProps) {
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

            <ScrollArea className="min-h-0 flex-1">
                <div className="space-y-1 px-3 pb-4">
                    {isLoading ? (
                        Array.from({ length: 8 }).map(
                            (_, index) => (
                                <div
                                    key={index}
                                    className="
                                        flex items-center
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
                        )
                    ) : channels.length === 0 ? (
                        <Empty>
                            <EmptyHeader>
                                <EmptyMedia variant="icon">
                                    <Icon icon={SearchX} />
                                </EmptyMedia>

                                <EmptyTitle>
                                    Aucune chaîne
                                </EmptyTitle>

                                <EmptyDescription>
                                    Aucun résultat disponible.
                                </EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        channels.map((channel) => (
                            <ChannelListItem
                                key={channel.id}
                                channel={channel}
                                selected={
                                    selectedChannelId === channel.id
                                }
                                onSelect={onSelect}
                            />
                        ))
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="
                                space-y-3 rounded-lg
                                bg-destructive/10 p-3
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
                    )}

                    {hasNextPage && !error && (
                        <Button
                            variant="outline"
                            className="mt-3 w-full"
                            onClick={loadMore}
                            disabled={isFetchingNextPage}
                        >
                            {isFetchingNextPage && (
                                <Icon
                                    icon={LoaderCircle}
                                    className="size-4 animate-spin"
                                />
                            )}

                            {isFetchingNextPage
                                ? "Chargement..."
                                : "Charger plus"}
                        </Button>
                    )}
                </div>
            </ScrollArea>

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
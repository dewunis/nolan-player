import { useCatalogNavigation } from "@/features/iptv/hooks/useCatalogNavigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

import {
    CategorySidebar,
} from "@/components/common/CategorySidebar";

import {
    useFullscreen,
} from "@/features/player/hooks/useFullscreen";

import { useLiveTV } from "../hooks/useLiveTV";
import { useHistoryMutation } from "@/features/history";

import { ChannelList } from "./ChannelList";
import { ChannelPreview } from "./ChannelPreview";

export function LiveTVContent() {
    const liveTV = useLiveTV();
  const navigation = useCatalogNavigation("live", liveTV.channels);
  const handledNavigation = useRef<string | null>(null);
    const history = useHistoryMutation();

    const { isFullscreen } = useFullscreen();

    function clearHistory() {
        if (liveTV.selectedSpecialCategory !== "recent") {
            return;
        }

        if (window.confirm("Effacer l’historique des chaînes de cette playlist ?")) {
            history.clearType("live");
        }
    }

    function clearAllHistory() {
        if (liveTV.selectedSpecialCategory !== "recent") {
            return;
        }

        if (window.confirm("Effacer tout l’historique de cette playlist ? Les progressions seront également supprimées.")) {
            history.clearAll();
        }
    }

    useEffect(() => {
        if (!navigation.item || handledNavigation.current === navigation.navigationKey) return;
        handledNavigation.current = navigation.navigationKey;
        liveTV.selectChannel(navigation.item);
    }, [navigation.item, navigation.navigationKey, liveTV.selectChannel]);

    return (
        <div
            className={cn(
                "grid h-full min-h-0 min-w-0 overflow-hidden",
                isFullscreen
                    ? "grid-cols-[minmax(0,1fr)]"
                    : "grid-cols-[240px_320px_minmax(0,1fr)]"
            )}
        >
            {/* Categories */}
            <div
                className={cn(
                    "h-full min-h-0 min-w-0 overflow-hidden",
                    isFullscreen && "hidden"
                )}
            >
                <CategorySidebar
                    categories={liveTV.categories}
                    selectedCategoryId={liveTV.selectedCategoryId}
                    onSelect={liveTV.selectCategory}
                    specialCategories={liveTV.specialCategories}
                    selectedSpecialCategory={liveTV.selectedSpecialCategory === "none" ? null : liveTV.selectedSpecialCategory}
                    onSelectSpecialCategory={liveTV.selectSpecialCategory}
                    total={liveTV.total}
                    isLoading={liveTV.categoriesLoading}
                    error={liveTV.categoriesError}
                    onRetry={liveTV.retryCategories}
                    allLabel="Toutes les chaînes"
                    onClearHistory={clearHistory}
                    clearHistoryDisabled={history.isPending}
                    onClearAllHistory={clearAllHistory}
                />
            </div>

            {/* Channels */}
            <div
                className={cn(
                    "h-full min-h-0 min-w-0 overflow-hidden",
                    isFullscreen && "hidden"
                )}
            >
                <ChannelList
                    key={JSON.stringify([
                        liveTV.selectedCategoryId,
                        liveTV.search,
                    ])}
                    channels={liveTV.channels}
                    total={liveTV.total}
                    selectedChannelId={
                        liveTV.selectedChannel?.id ?? null
                    }
                    onSelect={liveTV.selectChannel}
                    showHistoryAction={liveTV.selectedSpecialCategory === "recent"}
                    isLoading={liveTV.channelsLoading}
                    isFetchingNextPage={
                        liveTV.isFetchingNextPage
                    }
                    hasNextPage={liveTV.hasNextPage}
                    loadMore={liveTV.loadMore}
                    error={liveTV.channelsError}
                    onRetry={liveTV.retryChannels}
                />
            </div>

            {/* Video player */}
            <ChannelPreview
                channel={liveTV.selectedChannel}
            />
        </div>
    );
}

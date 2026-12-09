import { cn } from "@/lib/utils";

import {
    CategorySidebar,
} from "@/features/iptv/components/CategorySidebar";

import {
    useFullscreen,
} from "@/features/player/hooks/useFullscreen";

import { useLiveTV } from "../hooks/useLiveTV";

import { ChannelList } from "./ChannelList";
import { ChannelPreview } from "./ChannelPreview";

export function LiveTVContent() {
    const liveTV = useLiveTV();

    const { isFullscreen } = useFullscreen();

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
                    isLoading={liveTV.categoriesLoading}
                    error={liveTV.categoriesError}
                    onRetry={liveTV.retryCategories}
                    allLabel="Toutes les chaînes"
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
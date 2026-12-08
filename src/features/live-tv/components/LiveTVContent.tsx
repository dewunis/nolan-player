import { CategorySidebar } from "@/features/iptv/components/CategorySidebar";

import { useLiveTV } from "../hooks/useLiveTV";

import { ChannelList } from "./ChannelList";
import { ChannelPreview } from "./ChannelPreview";

function LiveTVContent() {
    const liveTV = useLiveTV();

    return (
        <div className="
            grid h-full min-h-0 min-w-0
            grid-cols-[240px_320px_minmax(0,1fr)]
            overflow-hidden
        ">
            <CategorySidebar
                categories={liveTV.categories}
                selectedCategoryId={liveTV.selectedCategoryId}
                onSelect={liveTV.selectCategory}
                isLoading={liveTV.categoriesLoading}
                error={liveTV.categoriesError}
                onRetry={() => {
                    void liveTV.retryCategories();
                }}
                allLabel="Toutes les chaînes"
            />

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
                onRetry={() => {
                    void liveTV.retryChannels();
                }}
            />

            <div className="min-h-0 min-w-0 overflow-hidden">
                <ChannelPreview
                    channel={liveTV.selectedChannel}
                />
            </div>
        </div>
    );
}

export { LiveTVContent };
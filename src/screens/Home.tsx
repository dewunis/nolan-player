import {
    HomeHeader,
    HomeContent,
    HomeFooter,
    useHomeSummary,
} from "@/features/home";

import { SyncProgressDialog } from
    "@/features/iptv/components/SyncProgressDialog";

import { useSyncProgress } from
    "@/features/iptv/hooks/useSyncProgress";

import { formatExpiration } from "@/lib/format-date";
import { Button } from "@/components/ui/button";

function Home() {
    const {
        activePlaylist,
        data,
        isLoading,
        isFetching,
        error,
        refresh,
        isSyncing: isManualSyncing,
    } = useHomeSummary();

    const {
        progress,
        isSyncing,
    } = useSyncProgress(activePlaylist?.id);

    const showSyncDialog =
        !!activePlaylist &&
        (isSyncing || isManualSyncing);

    const isRefreshing =
        isFetching || isSyncing;

    const dialogProgress =
        isManualSyncing &&
            !isSyncing &&
            progress?.stage !== "completed"
            ? null
            : progress;

    return (
        <>
            <div className="
                flex h-full flex-col
                justify-between gap-8
            ">
                <HomeHeader
                    onRefresh={refresh}
                    isRefreshing={isRefreshing}
                    canRefresh={!!activePlaylist}
                />

                <div className="space-y-4">
                    {error && (
                        <div
                            role="alert"
                            className="
                                flex items-center
                                justify-between gap-4
                                rounded-lg border
                                border-destructive/20
                                bg-destructive/10 p-4
                                text-sm text-destructive
                            "
                        >
                            <span>{error.message}</span>

                            <Button
                                variant="outline"
                                onClick={refresh}
                                disabled={
                                    isRefreshing ||
                                    !activePlaylist
                                }
                            >
                                Réessayer
                            </Button>
                        </div>
                    )}

                    <HomeContent
                        statistics={data?.statistics}
                        isLoading={isLoading}
                    />
                </div>

                <HomeFooter
                    playlistName={
                        activePlaylist?.name ??
                        "Aucune playlist"
                    }
                    expiresAt={
                        isLoading
                            ? "Chargement..."
                            : formatExpiration(
                                data?.account.expiresAt
                            )
                    }
                    version="0.1.0"
                />
            </div>

            <SyncProgressDialog
                open={showSyncDialog}
                playlistName={activePlaylist?.name ?? ""}
                progress={dialogProgress}
            />
        </>
    );
}

export { Home };
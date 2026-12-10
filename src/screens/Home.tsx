import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";

import {
    HomeHeader,
    HomeContent,
    HomeFooter,
    useHomeSummary,
} from "@/features/home";

import { SyncProgressDialog } from "@/features/iptv/components/SyncProgressDialog";

import { useSyncProgress } from "@/features/iptv/hooks/useSyncProgress";

import { formatExpiration } from "@/lib/format-date";
import { Button } from "@/components/ui/button";

function Home() {
    const [version, setVersion] = useState<string>("—");

    useEffect(() => {
        let disposed = false;
        void getVersion().then((value) => {
            if (!disposed) setVersion(value);
        }).catch(() => undefined);
        return () => { disposed = true; };
    }, []);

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
                    version={version}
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

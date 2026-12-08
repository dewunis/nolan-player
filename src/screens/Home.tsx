import {
    HomeHeader,
    HomeContent,
    HomeFooter,
    useHomeSummary,
} from "@/features/home";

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
    } = useHomeSummary();

    return (
        <div className="
            flex h-full flex-col
            justify-between gap-8
        ">
            <HomeHeader
                onRefresh={refresh}
                isRefreshing={isFetching}
                canRefresh={!!activePlaylist}
            />

            <div className="space-y-4">
                {error && (
                    <div
                        role="alert"
                        className="
                            flex items-center justify-between
                            gap-4 rounded-lg border
                            border-destructive/20
                            bg-destructive/10 p-4
                            text-sm text-destructive
                        "
                    >
                        <span>{error.message}</span>

                        <Button
                            variant="outline"
                            onClick={refresh}
                            disabled={isFetching || !activePlaylist}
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
                    activePlaylist?.name ?? "Aucune playlist"
                }
                expiresAt={
                    isLoading
                        ? "Chargement..."
                        : formatExpiration(data?.account.expiresAt)
                }
                version="0.1.0"
            />
        </div>
    );
}

export { Home };
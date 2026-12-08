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
        error,
        isError,
        isLoading,
        isFetching,
        refetch,
    } = useHomeSummary();

    function handleRefresh() {
        if (activePlaylist && !isFetching) {
            void refetch();
        }
    }

    return (
        <div className="
            flex h-full flex-col
            justify-between gap-8
        ">
            <HomeHeader
                onRefresh={handleRefresh}
                isRefreshing={isFetching}
                canRefresh={!!activePlaylist}
            />

            <div className="space-y-4">
                {isError && (
                    <div
                        role="alert"
                        className="
                            flex items-center justify-between
                            rounded-lg border
                            border-destructive/20
                            bg-destructive/10 p-4
                            text-sm text-destructive
                        "
                    >
                        <span>
                            {error?.message}
                        </span>

                        <Button
                            variant="outline"
                            onClick={handleRefresh}
                            disabled={isFetching}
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
                playlistName={activePlaylist?.name ?? "Aucune playlist"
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
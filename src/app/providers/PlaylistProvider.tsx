import { useEffect, type ReactNode, } from "react";

import { LoaderCircle } from "lucide-react";

import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";

import { usePlaylistStore } from "@/features/playlists";

type PlaylistProviderProps = {
    children: ReactNode;
};

function PlaylistProvider({
    children,
}: PlaylistProviderProps) {
    const initialize = usePlaylistStore(
        (state) => state.initialize
    );

    const isInitialized = usePlaylistStore(
        (state) => state.isInitialized
    );

    const initializationError = usePlaylistStore(
        (state) => state.initializationError
    );

    useEffect(() => {
        void initialize();
    }, [initialize]);

    if (initializationError) {
        return (
            <div className="
                flex h-screen flex-col
                items-center justify-center gap-4
            ">
                <p className="text-sm text-destructive">
                    {initializationError}
                </p>

                <Button
                    onClick={() => void initialize()}
                >
                    Réessayer
                </Button>
            </div>
        );
    }

    if (!isInitialized) {
        return (
            <div className="
                flex h-screen flex-col
                items-center justify-center gap-4
            ">
                <Icon
                    icon={LoaderCircle}
                    className="size-8 animate-spin text-primary"
                />

                <p className="text-sm text-muted-foreground">
                    Chargement des listes de lecture...
                </p>
            </div>
        );
    }

    return <>{children}</>;
}

export { PlaylistProvider };
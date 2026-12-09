import { Clapperboard } from "lucide-react";

import { SeriesContent } from "@/features/series";

import { usePlaylistStore } from "@/features/playlists";

export function Series() {
    const playlistId = usePlaylistStore(
        (state) => state.activePlaylistId,
    );

    if (!playlistId) {
        return (
            <div
                className="
          flex h-full min-h-0 flex-col
          items-center justify-center
          gap-4 p-6 text-center
        "
            >
                <div
                    className="
            flex size-16 items-center
            justify-center rounded-full
            bg-muted text-muted-foreground
          "
                >
                    <Clapperboard className="size-8" />
                </div>

                <div className="space-y-2">
                    <h2 className="text-lg font-semibold">
                        Aucune playlist sélectionnée
                    </h2>

                    <p className="text-sm text-muted-foreground">
                        Sélectionnez une playlist pour accéder aux séries.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <SeriesContent key={playlistId} />
    );
}
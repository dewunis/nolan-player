import { useCatalogNavigation } from "@/features/iptv/hooks/useCatalogNavigation";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { VodCatalog } from "@/features/vod";

import { usePlaylistStore } from "@/features/playlists";

import type { CatalogItem } from "@/core/iptv/catalog.types";

import { cn } from "@/lib/utils";

import { useMovies } from "../hooks/useMovies";

import { MovieDetails } from "./MovieDetails";
import { MoviePlayer } from "./MoviePlayer";

type MoviesView =
    | "catalog"
    | "details"
    | "player";

export function MoviesContent() {
    const movies = useMovies();
  const navigation = useCatalogNavigation("movie", movies.items);
  const handledNavigation = useRef<string | null>(null);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const playlistId = usePlaylistStore(
        (state) => state.activePlaylistId,
    );

    const [view, setView] =
        useState<MoviesView>("catalog");

    const [activeMovie, setActiveMovie] =
        useState<CatalogItem | null>(null);

    const [startPosition, setStartPosition] = useState(0);

    function openMovie(item: CatalogItem) {
        setActiveMovie(item);

        setView("details");
    }

    function closeMovie() {
        const returnTo = searchParams.get("returnTo");
        setView("catalog");

        setActiveMovie(null);

        movies.clearSelectedItem();

        if (returnTo) navigate(returnTo);
    }

    function playMovie(item: CatalogItem, position = 0) {
        if (!playlistId) {
            return;
        }

        setActiveMovie(item);
        setStartPosition(position);

        setView("player");
    }

    function closePlayer() {
        setView("details");
    }

    const catalogHidden =
        view !== "catalog";

    useEffect(() => {
        if (!navigation.item || handledNavigation.current === navigation.navigationKey) return;
        handledNavigation.current = navigation.navigationKey;
        if (navigation.autoplay) playMovie(navigation.item, navigation.item.completed ? 0 : navigation.item.positionSeconds ?? 0);
        else openMovie(navigation.item);
    }, [navigation.item, navigation.autoplay, navigation.navigationKey]);

    useEffect(() => {
        if (view === "catalog" && movies.selectedItem) {
            openMovie(movies.selectedItem);
        }
    }, [movies.selectedItem, view]);

    return (
        <div className="relative h-full min-h-0 w-full overflow-hidden">
            {/* Catalog */}
            <div
                inert={catalogHidden}
                aria-hidden={catalogHidden}
                className={cn(
                    "h-full min-h-0 w-full",
                    catalogHidden &&
                    "pointer-events-none invisible",
                )}
            >
                <VodCatalog
                    catalog={movies}
                    onSelectItem={openMovie}
                />
            </div>

            {/* Movie details */}
            {activeMovie && view === "details" && (
                <div className="absolute inset-0 z-10 overflow-hidden bg-background">
                    <MovieDetails
                        key={activeMovie.id}
                        item={activeMovie}
                        onBack={closeMovie}
                        onPlay={playMovie}
                    />
                </div>
            )}

            {/* Movie player */}
            {activeMovie &&
                playlistId &&
                view === "player" && (
                    <div className="absolute inset-0 z-20 overflow-hidden bg-background">
                        <MoviePlayer
                            key={`${playlistId}:${activeMovie.id}`}
                            playlistId={playlistId}
                            movie={activeMovie}
                            initialPosition={startPosition}
                            onBack={closePlayer}
                        />
                    </div>
                )}
        </div>
    );
}

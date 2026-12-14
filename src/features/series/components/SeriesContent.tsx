import { useCatalogNavigation } from "@/features/iptv/hooks/useCatalogNavigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { cn } from "@/lib/utils";
import { VodCatalog } from "@/features/vod";
import { usePlaylistStore } from "@/features/playlists";
import type { CatalogItem } from "@/core/iptv/catalog.types";
import type {
  SeriesDetails as SeriesDetailsData,
  SeriesEpisode,
} from "@/core/iptv/series.types";
import { useSeries } from "../hooks/useSeries";
import { SeriesDetails } from "./SeriesDetails";
import { SeriesPlayer } from "./SeriesPlayer";

export function SeriesContent() {
  const series = useSeries();
  const navigation = useCatalogNavigation("series", series.items);
  const handledNavigation = useRef<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const [activeSeries, setActiveSeries] = useState<CatalogItem | null>(null);
  const [view, setView] = useState<"catalog" | "details" | "player">("catalog");
  const [seriesData, setSeriesData] = useState<SeriesDetailsData | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<SeriesEpisode | null>(
    null,
  );
  const [startPosition, setStartPosition] = useState(0);

  const orderedEpisodes = useMemo(
    () =>
      seriesData?.seasons
        .filter((season) => season.episodes.length > 0)
        .flatMap((season) => season.episodes) ?? [],
    [seriesData],
  );
  const index = activeEpisode
    ? orderedEpisodes.findIndex((episode) => episode.id === activeEpisode.id)
    : -1;
  const previousEpisode = index > 0 ? orderedEpisodes[index - 1] : undefined;
  const nextEpisode =
    index >= 0 && index < orderedEpisodes.length - 1
      ? orderedEpisodes[index + 1]
      : undefined;

  function openSeries(item: CatalogItem) {
    setActiveSeries(item);
    setView("details");
  }
  function closeSeries() {
    const returnTo = searchParams.get("returnTo");
    setView("catalog");
    setActiveSeries(null);
    setSeriesData(null);
    setActiveEpisode(null);
    series.clearSelectedItem();
    if (returnTo) navigate(returnTo);
  }
  function playEpisode(episode: SeriesEpisode, position = 0) {
    if (!playlistId) return;
    setActiveEpisode(episode);
    setStartPosition(position);
    setView("player");
  }
  function changeEpisode(episode: SeriesEpisode) {
    setActiveEpisode(episode);
  }

  useEffect(() => {
    if (
      !navigation.item ||
      handledNavigation.current === navigation.navigationKey
    )
      return;
    handledNavigation.current = navigation.navigationKey;
    setActiveEpisode(null);
    setSeriesData(null);
    openSeries(navigation.item);
  }, [navigation.item, navigation.navigationKey]);

  useEffect(() => {
    if (view === "catalog" && series.selectedItem) {
      openSeries(series.selectedItem);
    }
  }, [series.selectedItem, view]);

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden">
      <div
        inert={view !== "catalog"}
        aria-hidden={view !== "catalog"}
        className={cn(
          "h-full min-h-0 w-full",
          view !== "catalog" && "pointer-events-none invisible",
        )}
      >
        <VodCatalog catalog={series} onSelectItem={openSeries} />
      </div>
      {activeSeries && (
        <div
          className={cn(
            "absolute inset-0 z-10 overflow-hidden bg-background",
            view === "player" && "pointer-events-none invisible",
          )}
          inert={view === "player"}
        >
          <SeriesDetails
            key={activeSeries.id}
            autoplay={
              navigation.autoplay && navigation.item?.id === activeSeries.id
            }
            item={activeSeries}
            onBack={closeSeries}
            onData={setSeriesData}
            onPlay={playEpisode}
            restoredEpisodeId={activeEpisode?.id ?? null}
          />
        </div>
      )}
      {activeSeries &&
        playlistId &&
        activeEpisode &&
        seriesData &&
        view === "player" && (
          <div className="absolute inset-0 z-20 overflow-hidden bg-background">
            <SeriesPlayer
              playlistId={playlistId}
              seriesTitle={seriesData.title || activeSeries.name}
              episode={activeEpisode}
              initialPosition={startPosition}
              previousEpisode={previousEpisode}
              nextEpisode={nextEpisode}
              onBack={() => setView("details")}
              onPrevious={(episode) => {
                setStartPosition(0);
                changeEpisode(episode);
              }}
              onNext={(episode) => {
                setStartPosition(0);
                changeEpisode(episode);
              }}
            />
          </div>
        )}
    </div>
  );
}

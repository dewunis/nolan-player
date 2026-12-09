import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  SeriesDetails,
  SeriesSeason,
  SeriesEpisode,
} from "@/core/iptv/series.types";

const EMPTY_SEASONS: SeriesSeason[] = [];

const EMPTY_EPISODES: SeriesEpisode[] = [];

function getDefaultSeason(seasons: SeriesSeason[]): SeriesSeason | null {
  return (
    seasons.find((season) => season.number > 0 && season.episodes.length > 0) ??
    seasons.find((season) => season.episodes.length > 0) ??
    seasons[0] ??
    null
  );
}

export function useSeriesEpisodes(
  series: SeriesDetails | null,
  restoredEpisodeId: number | null = null,
) {
  const [requestedSeasonNumber, setRequestedSeasonNumber] = useState<
    number | null
  >(null);

  const [requestedEpisodeId, setRequestedEpisodeId] = useState<number | null>(
    null,
  );

  const seasons = series?.seasons ?? EMPTY_SEASONS;

  useEffect(() => {
    if (restoredEpisodeId === null) {
      return;
    }

    const season = seasons.find((candidate) =>
      candidate.episodes.some((episode) => episode.id === restoredEpisodeId),
    );

    if (season) {
      setRequestedSeasonNumber(season.number);
      setRequestedEpisodeId(restoredEpisodeId);
    }
  }, [restoredEpisodeId, seasons]);

  const selectedSeason = useMemo(() => {
    return (
      seasons.find((season) => season.number === requestedSeasonNumber) ??
      getDefaultSeason(seasons)
    );
  }, [seasons, requestedSeasonNumber]);

  const episodes = selectedSeason?.episodes ?? EMPTY_EPISODES;

  const selectedEpisode = useMemo(() => {
    return (
      episodes.find((episode) => episode.id === requestedEpisodeId) ??
      episodes[0] ??
      null
    );
  }, [episodes, requestedEpisodeId]);

  const selectSeason = useCallback(
    (seasonNumber: number) => {
      const exists = seasons.some((season) => season.number === seasonNumber);

      if (!exists) {
        return;
      }

      setRequestedSeasonNumber(seasonNumber);

      setRequestedEpisodeId(null);
    },
    [seasons],
  );

  const selectEpisode = useCallback(
    (episodeId: number) => {
      const exists = episodes.some((episode) => episode.id === episodeId);

      if (!exists) {
        return;
      }

      setRequestedEpisodeId(episodeId);
    },
    [episodes],
  );

  const resetSelection = useCallback(() => {
    setRequestedSeasonNumber(null);

    setRequestedEpisodeId(null);
  }, []);

  return {
    seasons,

    totalSeasons: seasons.length,

    totalEpisodes: series?.totalEpisodes ?? 0,

    selectedSeason,

    selectedSeasonNumber: selectedSeason?.number ?? null,

    episodes,

    selectedEpisode,

    selectedEpisodeId: selectedEpisode?.id ?? null,

    selectSeason,

    selectEpisode,

    resetSelection,

    hasSeasons: seasons.length > 0,

    hasEpisodes: episodes.length > 0,
  };
}

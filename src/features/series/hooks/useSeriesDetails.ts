import { useQuery } from "@tanstack/react-query";

import { usePlaylistStore } from "@/features/playlists";

import { seriesRepository } from "@/infra/iptv/tauri-series.repository";

import { seriesQueryKeys } from "../queries/series-query-keys";

const SERIES_DETAILS_STALE_TIME = 30 * 60 * 1000;

const SERIES_DETAILS_GC_TIME = 60 * 60 * 1000;

export function useSeriesDetails(seriesId: number | null) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  const validSeriesId =
    seriesId !== null && Number.isSafeInteger(seriesId) && seriesId > 0;

  const query = useQuery({
    queryKey: seriesQueryKeys.details(playlistId ?? "", seriesId),

    enabled: Boolean(playlistId) && validSeriesId,

    queryFn: () => {
      if (!playlistId) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      if (
        seriesId === null ||
        !Number.isSafeInteger(seriesId) ||
        seriesId <= 0
      ) {
        throw new Error("Identifiant de série invalide.");
      }

      return seriesRepository.getDetails({
        playlistId,
        seriesId,
      });
    },

    staleTime: SERIES_DETAILS_STALE_TIME,

    gcTime: SERIES_DETAILS_GC_TIME,

    refetchOnWindowFocus: false,

    retry: false,
  });

  return {
    ...query,

    series: query.data ?? null,

    playlistId,

    seriesId,
  };
}

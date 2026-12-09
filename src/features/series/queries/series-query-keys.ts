import { catalogQueryKeys } from "@/features/iptv/queries/catalog-query-keys";

export const seriesQueryKeys = {
  playlist: (playlistId: string) =>
    [...catalogQueryKeys.playlist(playlistId), "series", "details"] as const,

  details: (playlistId: string, seriesId: number | null) =>
    [...seriesQueryKeys.playlist(playlistId), seriesId] as const,
};

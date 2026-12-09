import { catalogQueryKeys } from "@/features/iptv/queries/catalog-query-keys";

export const movieQueryKeys = {
  playlist: (playlistId: string) =>
    [...catalogQueryKeys.playlist(playlistId), "movie", "details"] as const,

  details: (playlistId: string, movieId: number | null) =>
    [...movieQueryKeys.playlist(playlistId), movieId] as const,
};

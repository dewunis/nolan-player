import type { MediaType } from "@/core/iptv/catalog.types";

export const favoritesQueryKeys = {
  all: ["activity", "favorites"] as const,
  playlist: (playlistId: string) =>
    [...favoritesQueryKeys.all, playlistId] as const,
  ids: (playlistId: string, mediaType: MediaType) =>
    [...favoritesQueryKeys.playlist(playlistId), "ids", mediaType] as const,
  counts: (playlistId: string) =>
    [...favoritesQueryKeys.playlist(playlistId), "counts"] as const,
};

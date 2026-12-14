import type { MediaType } from "@/core/iptv/catalog.types";

export const historyQueryKeys = {
  all: ["activity", "history"] as const,
  playlist: (playlistId: string) =>
    [...historyQueryKeys.all, playlistId] as const,
  progress: (playlistId: string, mediaType: MediaType, mediaId: number) =>
    [
      ...historyQueryKeys.playlist(playlistId),
      "progress",
      mediaType,
      mediaId,
    ] as const,
};

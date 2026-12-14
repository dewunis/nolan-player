import { useMutation, useQueryClient } from "@tanstack/react-query";

import { usePlaylistStore } from "@/features/playlists";
import { activityRepository } from "@/infra/iptv/tauri-activity.repository";
import type { MediaType } from "@/core/iptv/catalog.types";

import { favoritesQueryKeys } from "@/features/favorites/queries/favorites-query-keys";
import { historyQueryKeys } from "../queries/history-query-keys";

export function useHistoryMutation() {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const client = useQueryClient();

  const mutation = useMutation({
    mutationFn: (request: { mediaType?: MediaType; mediaId?: number }) => {
      if (!playlistId) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      return activityRepository.deleteHistory({
        playlistId,
        ...request,
      });
    },
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: historyQueryKeys.playlist(playlistId ?? ""),
      });
      void client.invalidateQueries({
        queryKey: favoritesQueryKeys.counts(playlistId ?? ""),
      });
      void client.invalidateQueries({
        queryKey: ["iptv", "catalog", playlistId],
      });
    },
  });

  return {
    remove: (mediaType: MediaType, mediaId: number) =>
      mutation.mutate({ mediaType, mediaId }),
    clearType: (mediaType: MediaType) => mutation.mutate({ mediaType }),
    clearAll: () => mutation.mutate({}),
    isPending: mutation.isPending,
    error: mutation.error,
  };
}

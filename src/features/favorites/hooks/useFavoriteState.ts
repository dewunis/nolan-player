import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { activityRepository } from "@/infra/iptv/tauri-activity.repository";
import type { MediaType } from "@/core/iptv/catalog.types";
import { favoritesQueryKeys } from "../queries/favorites-query-keys";

export function useFavoriteState(mediaType: MediaType) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: favoritesQueryKeys.ids(playlistId ?? "", mediaType),
    enabled: Boolean(playlistId),
    queryFn: () =>
      activityRepository.getFavorites({ playlistId: playlistId!, mediaType }),
    staleTime: 30_000,
  });
  const mutation = useMutation({
    mutationFn: (mediaId: number) =>
      activityRepository.toggleFavorite({
        playlistId: playlistId!,
        mediaType,
        mediaId,
      }),
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: favoritesQueryKeys.playlist(playlistId ?? ""),
      });
      void client.invalidateQueries({
        queryKey: ["iptv", "catalog", playlistId],
      });
    },
  });
  const ids = new Set((query.data ?? []).map((favorite) => favorite.mediaId));
  return {
    ids,
    isFavorite: (mediaId: number) => ids.has(mediaId),
    toggle: mutation.mutate,
    isPending: mutation.isPending,
  };
}

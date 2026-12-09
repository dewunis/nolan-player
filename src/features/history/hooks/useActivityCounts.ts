import { useQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { activityRepository } from "@/infra/iptv/tauri-activity.repository";
import { favoritesQueryKeys } from "@/features/favorites/queries/favorites-query-keys";

export function useActivityCounts() {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  return useQuery({
    queryKey: favoritesQueryKeys.counts(playlistId ?? ""),
    enabled: Boolean(playlistId),
    queryFn: () => activityRepository.getCounts(playlistId!),
    staleTime: 15_000,
  });
}

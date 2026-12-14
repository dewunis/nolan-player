import { useQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { activityRepository } from "@/infra/iptv/tauri-activity.repository";
import type { MediaType } from "@/core/iptv/catalog.types";
import { historyQueryKeys } from "../queries/history-query-keys";

export function usePlaybackProgress(
  mediaType: MediaType,
  mediaId: number | null,
) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const query = useQuery({
    queryKey: historyQueryKeys.progress(
      playlistId ?? "",
      mediaType,
      mediaId ?? 0,
    ),
    enabled: Boolean(playlistId && mediaId),
    queryFn: () =>
      activityRepository.getProgress({
        playlistId: playlistId!,
        mediaType,
        mediaId: mediaId!,
      }),
    staleTime: 15_000,
  });
  return { ...query, progress: query.data ?? null };
}

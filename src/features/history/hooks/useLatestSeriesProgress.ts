import { useQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { activityRepository } from "@/infra/iptv/tauri-activity.repository";
import { historyQueryKeys } from "../queries/history-query-keys";

export function useLatestSeriesProgress(seriesId: number | null) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const query = useQuery({
    queryKey: [
      ...historyQueryKeys.playlist(playlistId ?? ""),
      "latest-series",
      seriesId ?? 0,
    ],
    enabled: Boolean(playlistId && seriesId),
    queryFn: () =>
      activityRepository.getLatestSeriesProgress({
        playlistId: playlistId!,
        seriesId: seriesId!,
      }),
    staleTime: 15_000,
  });
  return { ...query, progress: query.data ?? null };
}

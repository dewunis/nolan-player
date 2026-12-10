import { useDebounce } from "@/hooks/useDebounce";
import { useQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { epgRepository } from "@/infra/iptv/tauri-epg.repository";
import type { CatalogItem } from "@/core/iptv/catalog.types";

export function useChannelEpg(channel: CatalogItem | null) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const streamId = channel?.id ?? null;
  const settledStreamId = useDebounce(streamId, 350);
  const query = useQuery({
    queryKey: ["iptv", "epg", playlistId ?? "", streamId ?? 0],
    enabled: !!playlistId && streamId !== null && streamId === settledStreamId,
    queryFn: () => epgRepository.getShortEpg(playlistId!, streamId!),
    staleTime: 60_000,
    retry: 1,
    retryDelay: 3_000,
    refetchOnWindowFocus: false,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    gcTime: 5 * 60_000,
  });

  return { ...query, programs: query.data ?? [] };
}

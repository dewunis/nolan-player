import { useQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { usePlaylistSync } from "@/features/iptv/hooks/usePlaylistSync";
import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";


function useHomeSummary() {
  const activePlaylist = usePlaylistStore((state) =>
    state.playlists.find((playlist) => playlist.id === state.activePlaylistId),
  );

  const sync = usePlaylistSync();

  const query = useQuery({
    queryKey: ["iptv", "summary", activePlaylist?.id],

    enabled: !!activePlaylist,

    retry: false,

    refetchOnWindowFocus: false,

    queryFn: async () => {
      if (!activePlaylist) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      const localSummary = await iptvRepository.getSummary({
        playlistId: activePlaylist.id,
      });

      if (localSummary) {
        return localSummary;
      }

      return iptvRepository.synchronize(activePlaylist.id);
    },
  });

  const isSyncing = sync.isPending && sync.variables === activePlaylist?.id;

  const syncError = sync.variables === activePlaylist?.id ? sync.error : null;

  const error =
    syncError ??
    (sync.isSuccess && sync.variables === activePlaylist?.id
      ? null
      : query.error);

  function refresh() {
    if (!activePlaylist || query.isFetching || sync.isPending) {
      return;
    }

    if (!query.data) {
      sync.reset();
      void query.refetch();
      return;
    }

    sync.mutate(activePlaylist.id);
  }

  return {
    ...query,

    activePlaylist,

    refresh,

    isSyncing,

    isLoading: query.isLoading || (isSyncing && !query.data),

    isFetching: query.isFetching || isSyncing,

    isError: !!error,

    error,
  };
}

export { useHomeSummary };

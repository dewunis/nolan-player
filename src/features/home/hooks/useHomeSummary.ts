import { useQuery } from "@tanstack/react-query";

import { usePlaylistStore } from "@/features/playlists";
import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";

function useHomeSummary() {
  const activePlaylist = usePlaylistStore((state) =>
    state.playlists.find((playlist) => playlist.id === state.activePlaylistId),
  );

  const query = useQuery({
    queryKey: [
      "iptv",
      "summary",
      activePlaylist?.id,
      activePlaylist?.serverUrl,
      activePlaylist?.username,
    ],

    enabled: !!activePlaylist,

    queryFn: () => {
      if (!activePlaylist) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      return iptvRepository.getSummary({
        playlistId: activePlaylist.id,
        serverUrl: activePlaylist.serverUrl,
        username: activePlaylist.username,
      });
    },
  });

  return {
    activePlaylist,
    ...query,
  };
}

export { useHomeSummary };

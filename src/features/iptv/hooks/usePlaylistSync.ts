import { useMutation, useQueryClient } from "@tanstack/react-query";
import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";
import { catalogQueryKeys } from "../queries/catalog-query-keys";

function usePlaylistSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["iptv", "sync"],

    mutationFn: (playlistId: string) => {
      return iptvRepository.synchronize(playlistId);
    },

    onSuccess: async (summary, playlistId) => {
      queryClient.setQueryData(["iptv", "summary", playlistId], summary);

      await queryClient.invalidateQueries({
        queryKey: catalogQueryKeys.playlist(playlistId),
      });
    },

    retry: false,
  });
}

export { usePlaylistSync };

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";

function usePlaylistSync() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ["iptv", "sync"],

    mutationFn: (playlistId: string) => {
      return iptvRepository.synchronize(playlistId);
    },

    onSuccess: (summary, playlistId) => {
      queryClient.setQueryData(["iptv", "summary", playlistId], summary);
    },

    retry: false,
  });

  return mutation;
}

export { usePlaylistSync };

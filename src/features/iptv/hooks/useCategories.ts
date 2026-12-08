import { useQuery } from "@tanstack/react-query";
import { catalogRepository } from "@/infra/iptv/tauri-catalog.repository";
import { usePlaylistStore } from "@/features/playlists";


import type { MediaType } from "@/core/iptv/catalog.types";

import { catalogQueryKeys } from "../queries/catalog-query-keys";

function useCategories(mediaType: MediaType) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  return useQuery({
    queryKey: catalogQueryKeys.categories(playlistId ?? "", mediaType),

    enabled: !!playlistId,

    queryFn: () => {
      if (!playlistId) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      return catalogRepository.getCategories(playlistId, mediaType);
    },

    staleTime: Infinity,
  });
}

export { useCategories };

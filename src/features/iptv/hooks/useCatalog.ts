import { useInfiniteQuery } from "@tanstack/react-query";
import { usePlaylistStore } from "@/features/playlists";
import { useDebounce } from "@/hooks/useDebounce";
import { catalogRepository } from "@/infra/iptv/tauri-catalog.repository";

import type { MediaType } from "@/core/iptv/catalog.types";

import { catalogQueryKeys } from "../queries/catalog-query-keys";

type UseCatalogOptions = {
  mediaType: MediaType;
  categoryId?: string | null;
  search?: string;
  pageSize?: number;
};

function useCatalog({
  mediaType,
  categoryId = null,
  search = "",
  pageSize = 50,
}: UseCatalogOptions) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  const debouncedSearch = useDebounce(search.trim(), 300);

  const query = useInfiniteQuery({
    queryKey: catalogQueryKeys.items(
      playlistId ?? "",
      mediaType,
      categoryId,
      debouncedSearch,
      pageSize,
    ),

    enabled: !!playlistId,

    initialPageParam: 1,

    queryFn: ({ pageParam }) => {
      if (!playlistId) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      return catalogRepository.getItems({
        playlistId,
        mediaType,
        categoryId,
        search: debouncedSearch,
        page: pageParam,
        pageSize,
      });
    },

    getNextPageParam: (lastPage) => {
      return lastPage.nextPage ?? undefined;
    },

    staleTime: Infinity,
  });

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  const total = query.data?.pages[0]?.total ?? 0;

  function loadMore() {
    if (query.hasNextPage && !query.isFetching) {
      void query.fetchNextPage();
    }
  }

  return {
    ...query,
    items,
    total,
    loadMore,
    isSearching: search.trim() !== debouncedSearch,
  };
}

export { useCatalog };

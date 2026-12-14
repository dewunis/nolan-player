import { useCallback, useMemo } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";

import { usePlaylistStore } from "@/features/playlists";
import { useDebounce } from "@/hooks/useDebounce";

import { catalogRepository } from "@/infra/iptv/tauri-catalog.repository";

import type {
  MediaType,
  CatalogSortOrder,
  CatalogSpecialCategory,
} from "@/core/iptv/catalog.types";

import { catalogQueryKeys } from "../queries/catalog-query-keys";

type UseCatalogOptions = {
  mediaType: MediaType;
  categoryId?: string | null;
  search?: string;
  pageSize?: number;
  enabled?: boolean;
  sort?: CatalogSortOrder;
  special?: CatalogSpecialCategory;
};

function useCatalog({
  mediaType,
  categoryId = null,
  search = "",
  pageSize = 50,
  enabled = true,
  sort = "name-asc",
  special = "none",
}: UseCatalogOptions) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  const normalizedSearch = search.trim();

  const debouncedSearch = useDebounce(normalizedSearch, 300);

  const query = useInfiniteQuery({
    queryKey: catalogQueryKeys.items(
      playlistId ?? "",
      mediaType,
      categoryId,
      debouncedSearch,
      pageSize,
      sort,
      special,
    ),

    enabled: !!playlistId && enabled,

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
        sort,
        special,
      });
    },

    getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,

    staleTime: Infinity,
  });

  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const total = query.data?.pages[0]?.total ?? 0;

  const {
    hasNextPage,
    isFetching,
    fetchNextPage,
    isFetchNextPageError,
    refetch,
  } = query;

  const loadMore = useCallback(async () => {
    if (!enabled || !hasNextPage || isFetching) {
      return;
    }

    await fetchNextPage({
      cancelRefetch: false,
    });
  }, [enabled, hasNextPage, isFetching, fetchNextPage]);

  const retry = useCallback(async () => {
    if (isFetchNextPageError) {
      await fetchNextPage({
        cancelRefetch: false,
      });

      return;
    }

    await refetch();
  }, [isFetchNextPageError, fetchNextPage, refetch]);

  return {
    ...query,

    items,
    total,

    sort,
    special,

    loadMore,
    retry,

    debouncedSearch,

    isSearching: normalizedSearch !== debouncedSearch,
  };
}

export { useCatalog };

import { useState } from "react";
import { useSearchParams } from "react-router";

import { useCategories } from "@/features/iptv/hooks/useCategories";

import { useCatalog } from "@/features/iptv/hooks/useCatalog";

import type { CatalogItem } from "@/core/iptv/catalog.types";

function useLiveTV() {
  const [searchParams] = useSearchParams();

  const search = searchParams.get("q") ?? "";

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  const [selectedChannel, setSelectedChannel] = useState<CatalogItem | null>(
    null,
  );

  const categoriesQuery = useCategories("live");

  const catalogQuery = useCatalog({
    mediaType: "live",
    categoryId: selectedCategoryId,
    search,
    pageSize: 50,
  });

  function selectCategory(categoryId: string | null) {
    setSelectedCategoryId(categoryId);
  }

  function selectChannel(channel: CatalogItem) {
    setSelectedChannel(channel);
  }

  return {
    search,

    categories: categoriesQuery.data ?? [],
    categoriesLoading: categoriesQuery.isLoading,
    categoriesError: categoriesQuery.error,
    retryCategories: categoriesQuery.refetch,

    selectedCategoryId,
    selectCategory,

    channels: catalogQuery.items,
    total: catalogQuery.total,

    channelsLoading: catalogQuery.isLoading,
    channelsError: catalogQuery.error,
    retryChannels: catalogQuery.refetch,

    isSearching: catalogQuery.isSearching,
    isFetchingNextPage: catalogQuery.isFetchingNextPage,
    hasNextPage: catalogQuery.hasNextPage,
    loadMore: catalogQuery.loadMore,

    selectedChannel,
    selectChannel,
  };
}

export { useLiveTV };

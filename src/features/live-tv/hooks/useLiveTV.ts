import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { useCategories } from "@/features/iptv/hooks/useCategories";

import { useCatalog } from "@/features/iptv/hooks/useCatalog";

import type { CatalogItem } from "@/core/iptv/catalog.types";
import type { CatalogSpecialCategory } from "@/core/iptv/catalog.types";
import { useActivityCounts } from "@/features/history";
import { useTranslation } from "react-i18next";

function useLiveTV() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const search = searchParams.get("q") ?? "";

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  const [selectedChannel, setSelectedChannel] = useState<CatalogItem | null>(
    null,
  );

  const [selectedSpecialCategory, setSelectedSpecialCategory] =
    useState<CatalogSpecialCategory | null>(() => {
      const value = searchParams.get("special");
      return value === "recent" || value === "favorites" ? value : null;
    });

  const specialParam = searchParams.get("special");

  useEffect(() => {
    const value = specialParam;
    setSelectedSpecialCategory(
      value === "recent" || value === "favorites" ? value : null,
    );
    setSelectedCategoryId(null);
  }, [specialParam]);

  const categoriesQuery = useCategories("live");
  const activityCounts = useActivityCounts();

  const catalogQuery = useCatalog({
    mediaType: "live",
    categoryId: selectedCategoryId,
    search,
    pageSize: 50,
    special: selectedSpecialCategory ?? "none",
  });

  function selectCategory(categoryId: string | null) {
    setSelectedCategoryId(categoryId);
    setSelectedSpecialCategory(null);
  }

  const selectSpecialCategory = useCallback(
    (category: CatalogSpecialCategory) => {
      setSelectedSpecialCategory(category);
      setSelectedCategoryId(null);
      setSelectedChannel(null);
    },
    [],
  );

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
    selectedSpecialCategory,
    selectCategory,
    selectSpecialCategory,
    specialCategories: [
      {
        type: "recent" as const,
        label: t("extra:search.recent"),
        count: activityCounts.data?.liveRecent,
      },
      {
        type: "favorites" as const,
        label: t("common:favorites"),
        count: activityCounts.data?.liveFavorites,
      },
    ],

    channels: catalogQuery.items,
    total: catalogQuery.total,

    channelsLoading: catalogQuery.isLoading,
    channelsError: catalogQuery.error,
    retryChannels: catalogQuery.retry,

    isSearching: catalogQuery.isSearching,
    isFetchingNextPage: catalogQuery.isFetchingNextPage,
    hasNextPage: catalogQuery.hasNextPage,
    loadMore: catalogQuery.loadMore,

    selectedChannel,
    selectChannel,
  };
}

export { useLiveTV };

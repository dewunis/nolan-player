import { useCallback, useEffect, useState } from "react";

import { useSearchParams } from "react-router";

import { useCategories } from "@/features/iptv/hooks/useCategories";
import { useCatalog } from "@/features/iptv/hooks/useCatalog";

import type {
  CatalogItem,
  CatalogSpecialCategory,
} from "@/core/iptv/catalog.types";
import { useActivityCounts } from "@/features/history";

import type {
  VodCatalogFilter,
  VodMediaType,
  VodSortOrder,
} from "../types/vod";

import { VOD_CATALOG_CONFIG } from "../constants/catalog";

import { VOD_DEFAULT_SORT, isVodSortOrder } from "../constants/sort";

export function useVodCatalog(mediaType: VodMediaType) {
  const [searchParams] = useSearchParams();

  const search = searchParams.get("q") ?? "";

  const config = VOD_CATALOG_CONFIG[mediaType];

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);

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

  const [sort, setSort] = useState<VodSortOrder>(VOD_DEFAULT_SORT);

  const categoriesQuery = useCategories(mediaType);

  const activityCounts = useActivityCounts();

  const catalogQuery = useCatalog({
    mediaType,
    categoryId: selectedCategoryId,
    search,
    pageSize: 50,
    sort,
    special: selectedSpecialCategory ?? "none",
  });

  const categories = categoriesQuery.data ?? [];

  const selectedCategory =
    categories.find((category) => category.categoryId === selectedCategoryId) ??
    null;

  const filter: VodCatalogFilter =
    selectedCategoryId === null
      ? {
          type: "all",
        }
      : {
          type: "category",
          categoryId: selectedCategoryId,
        };

  const title =
    selectedSpecialCategory === "recent"
      ? "Vu récemment"
      : selectedSpecialCategory === "favorites"
        ? "Favoris"
        : (selectedCategory?.name ?? config.allLabel);

  const selectCategory = useCallback((categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setSelectedSpecialCategory(null);
    setSelectedItem(null);
  }, []);

  const selectSpecialCategory = useCallback(
    (category: CatalogSpecialCategory) => {
      setSelectedSpecialCategory(category);
      setSelectedCategoryId(null);
      setSelectedItem(null);
    },
    [],
  );

  const selectItem = useCallback((item: CatalogItem) => {
    setSelectedItem(item);
  }, []);

  const clearSelectedItem = useCallback(() => {
    setSelectedItem(null);
  }, []);

  const changeSort = useCallback((nextSort: VodSortOrder) => {
    if (!isVodSortOrder(nextSort)) {
      return;
    }

    setSort(nextSort);
    setSelectedItem(null);
  }, []);

  const gridKey = JSON.stringify([
    mediaType,
    selectedCategoryId,
    selectedSpecialCategory,
    catalogQuery.debouncedSearch,
    sort,
  ]);

  return {
    mediaType,

    config,

    search,

    filter,

    title,

    gridKey,

    sort,
    changeSort,

    categories,

    categoriesLoading: categoriesQuery.isLoading,

    categoriesError: categoriesQuery.error,

    retryCategories: categoriesQuery.refetch,

    selectedCategoryId,

    selectedSpecialCategory,

    selectedCategory,

    selectCategory,
    selectSpecialCategory,
    specialCategories: [
      {
        type: "recent" as const,
        label: "Vu récemment",
        count:
          mediaType === "movie"
            ? activityCounts.data?.movieRecent
            : activityCounts.data?.seriesRecent,
      },
      {
        type: "favorites" as const,
        label: "Favoris",
        count:
          mediaType === "movie"
            ? activityCounts.data?.movieFavorites
            : activityCounts.data?.seriesFavorites,
      },
    ],

    items: catalogQuery.items,

    total: catalogQuery.total,

    itemsLoading: catalogQuery.isLoading,

    itemsError: catalogQuery.error,

    retryItems: catalogQuery.retry,

    isSearching: catalogQuery.isSearching,

    isFetchingNextPage: catalogQuery.isFetchingNextPage,

    hasNextPage: catalogQuery.hasNextPage,

    loadMore: catalogQuery.loadMore,

    selectedItem,

    selectedItemId: selectedItem?.id ?? null,

    selectItem,

    clearSelectedItem,
  };
}

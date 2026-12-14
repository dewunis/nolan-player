import type {
  MediaType,
  CatalogSortOrder,
  CatalogSpecialCategory,
} from "@/core/iptv/catalog.types";

const catalogQueryKeys = {
  all: ["iptv", "catalog"] as const,

  playlist: (playlistId: string) =>
    [...catalogQueryKeys.all, playlistId] as const,

  categories: (playlistId: string, mediaType: MediaType) =>
    [
      ...catalogQueryKeys.playlist(playlistId),
      mediaType,
      "categories",
    ] as const,

  items: (
    playlistId: string,
    mediaType: MediaType,
    categoryId: string | null,
    search: string,
    pageSize: number,
    sort: CatalogSortOrder = "name-asc",
    special: CatalogSpecialCategory = "none",
  ) =>
    [
      ...catalogQueryKeys.playlist(playlistId),
      mediaType,
      "items",
      categoryId,
      search,
      pageSize,
      sort,
      special,
    ] as const,
};

export { catalogQueryKeys };

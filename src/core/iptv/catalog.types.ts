type MediaType = "live" | "movie" | "series";

type CatalogSortOrder = "name-asc" | "name-desc" | "rating-desc" | "id-asc";

type CatalogSpecialCategory = "none" | "recent" | "favorites";

type CatalogCategory = {
  categoryId: string;
  name: string;
  parentId: string | null;
};

type CatalogItem = {
  id: number;
  name: string;
  image: string | null;
  categoryId: string | null;
  rating: number | null;
  containerExtension: string | null;
  tvArchive: boolean;
  tvArchiveDuration: number;
  positionSeconds: number | null;
  durationSeconds: number | null;
  completed: boolean;
  lastPlayedAt: number | null;
  favoriteCreatedAt: number | null;
};

type CatalogQuery = {
  playlistId: string;
  mediaType: MediaType;
  categoryId?: string | null;
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: CatalogSortOrder;
  special?: CatalogSpecialCategory;
};

type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  nextPage: number | null;
};

export type {
  MediaType,
  CatalogSortOrder,
  CatalogSpecialCategory,
  CatalogCategory,
  CatalogItem,
  CatalogQuery,
  PaginatedResult,
};

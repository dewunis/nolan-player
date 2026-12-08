type MediaType = "live" | "movie" | "series";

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
};

type CatalogQuery = {
  playlistId: string;
  mediaType: MediaType;
  categoryId?: string | null;
  search?: string;
  page?: number;
  pageSize?: number;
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
  CatalogCategory,
  CatalogItem,
  CatalogQuery,
  PaginatedResult,
};

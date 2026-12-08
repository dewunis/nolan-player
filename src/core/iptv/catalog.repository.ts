import type {
  MediaType,
  CatalogCategory,
  CatalogItem,
  CatalogQuery,
  PaginatedResult,
} from "./catalog.types";

interface CatalogRepository {
  getCategories(
    playlistId: string,
    mediaType: MediaType,
  ): Promise<CatalogCategory[]>;

  getItems(params: CatalogQuery): Promise<PaginatedResult<CatalogItem>>;
}

export type { CatalogRepository };

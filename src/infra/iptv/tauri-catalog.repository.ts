import { invoke } from "@tauri-apps/api/core";
import type { CatalogRepository } from "@/core/iptv/catalog.repository";

import type {
  MediaType,
  CatalogCategory,
  CatalogItem,
  CatalogQuery,
  PaginatedResult,
} from "@/core/iptv/catalog.types";

function normalizeError(error: unknown, fallback: string): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === "string" ? error : fallback);
}

class TauriCatalogRepository implements CatalogRepository {
  async getCategories(
    playlistId: string,
    mediaType: MediaType,
  ): Promise<CatalogCategory[]> {
    try {
      return await invoke<CatalogCategory[]>("get_categories", {
        playlistId,
        mediaType,
      });
    } catch (error) {
      throw normalizeError(error, "Impossible de récupérer les catégories.");
    }
  }

  async getItems(params: CatalogQuery): Promise<PaginatedResult<CatalogItem>> {
    try {
      return await invoke<PaginatedResult<CatalogItem>>("get_catalog_items", {
        params,
      });
    } catch (error) {
      throw normalizeError(error, "Impossible de récupérer le catalogue.");
    }
  }
}

const catalogRepository = new TauriCatalogRepository();

export { catalogRepository };

import type { CatalogSortOrder } from "@/core/iptv/catalog.types";

export type VodMediaType = "movie" | "series";

export type VodCatalogFilter =
  | {
      type: "all";
    }
  | {
      type: "category";
      categoryId: string;
    }
  | {
      type: "recent";
    }
  | {
      type: "favorites";
    };

export type VodSortOrder = CatalogSortOrder;

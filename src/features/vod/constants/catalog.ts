import type { VodMediaType } from "../types/vod";

interface VodCatalogConfig {
  title: string;
  allLabel: string;
  recentLabel: string;
  favoritesLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  singularLabel: string;
  pluralLabel: string;
}

export const VOD_CATALOG_CONFIG: Record<VodMediaType, VodCatalogConfig> = {
  movie: {
    title: "Films",
    allLabel: "Tous les films",
    recentLabel: "Vu récemment",
    favoritesLabel: "Favoris",
    emptyTitle: "Aucun film disponible",
    emptyDescription: "Sélectionnez une autre catégorie ou modifiez votre recherche.",
    singularLabel: "film",
    pluralLabel: "films",
  },

  series: {
    title: "Séries",
    allLabel: "Toutes les séries",
    recentLabel: "Vu récemment",
    favoritesLabel: "Favoris",
    emptyTitle: "Aucune série disponible",
    emptyDescription: "Sélectionnez une autre catégorie ou modifiez votre recherche.",
    singularLabel: "série",
    pluralLabel: "séries",
  },
};

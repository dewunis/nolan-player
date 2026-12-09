import type { VodSortOrder } from "../types/vod";

interface VodSortOption {
  label: string;
  value: VodSortOrder;
}

export const VOD_DEFAULT_SORT: VodSortOrder = "name-asc";

export const VOD_SORT_OPTIONS: VodSortOption[] = [
  {
    label: "Titre (A–Z)",
    value: "name-asc",
  },
  {
    label: "Titre (Z–A)",
    value: "name-desc",
  },
  {
    label: "Mieux notés",
    value: "rating-desc",
  },
  {
    label: "Par numéro",
    value: "id-asc",
  },
];

export function isVodSortOrder(value: unknown): value is VodSortOrder {
  return VOD_SORT_OPTIONS.some((option) => option.value === value);
}

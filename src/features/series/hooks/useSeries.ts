import { useVodCatalog } from "@/features/vod";

export function useSeries() {
  return useVodCatalog("series");
}

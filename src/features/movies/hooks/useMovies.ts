import { useVodCatalog } from "@/features/vod";

export function useMovies() {
  return useVodCatalog("movie");
}

import { useLocation, useSearchParams } from "react-router";
import type { CatalogItem, MediaType } from "@/core/iptv/catalog.types";
import { usePlaylistStore } from "@/features/playlists";

export type CatalogNavigationState = {
  item: CatalogItem;
  playlistId: string;
  mediaType: MediaType;
  autoplay: boolean;
};

export function useCatalogNavigation(
  mediaType: MediaType,
  items: CatalogItem[],
) {
  const location = useLocation();
  const [params] = useSearchParams();
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const state = location.state as CatalogNavigationState | null;
  const mediaId = Number(params.get("mediaId"));
  const matches =
    state?.playlistId === playlistId &&
    state?.mediaType === mediaType &&
    state?.item?.id === mediaId;

  return {
    item: matches ? state.item : items.find((item) => item.id === mediaId),
    autoplay: matches && state.autoplay,
    navigationKey: `${playlistId}:${mediaType}:${mediaId}`,
  };
}

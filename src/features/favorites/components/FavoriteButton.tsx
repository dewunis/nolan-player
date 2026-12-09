import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavoriteState } from "../hooks/useFavoriteState";
import type { MediaType } from "@/core/iptv/catalog.types";

export function FavoriteButton({ mediaType, mediaId, className = "" }: { mediaType: MediaType; mediaId: number; className?: string }) {
  const favorites = useFavoriteState(mediaType);
  const favorite = favorites.isFavorite(mediaId);
  return <Button type="button" variant="secondary" size="icon" className={className} disabled={favorites.isPending} aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"} title={favorite ? "Retirer des favoris" : "Ajouter aux favoris"} onClick={(event) => { event.stopPropagation(); favorites.toggle(mediaId); }}><Heart className={favorite ? "size-4 fill-primary text-primary" : "size-4"} /></Button>;
}

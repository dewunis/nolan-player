import { Heart } from "lucide-react";
import { FavoritesContent } from "@/features/favorites";
import { usePlaylistStore } from "@/features/playlists";

export function Favorites() {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  if (!playlistId)
    return (
      <div className="flex h-full items-center justify-center gap-3 text-muted-foreground">
        <Heart className="size-7" />
        Aucune playlist sélectionnée
      </div>
    );
  return <FavoritesContent />;
}

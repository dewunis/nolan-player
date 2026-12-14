import type { CatalogItem } from "@/core/iptv/catalog.types";
import { VodPlayer } from "@/features/player";

interface MoviePlayerProps {
  playlistId: string;
  movie: CatalogItem;
  initialPosition?: number;
  onBack: () => void;
}

export function MoviePlayer({
  playlistId,
  movie,
  initialPosition = 0,
  onBack,
}: MoviePlayerProps) {
  return (
    <VodPlayer
      request={{
        playlistId,
        mediaId: movie.id,
        mediaType: "movie",
        streamFormat: null,
      }}
      title={movie.name}
      subtitle="Lecture du film"
      initialPosition={initialPosition}
      onBack={onBack}
    />
  );
}

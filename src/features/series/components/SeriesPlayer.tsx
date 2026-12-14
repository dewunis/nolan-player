import type { PlaybackRequest } from "@/core/player/types";
import type { SeriesEpisode } from "@/core/iptv/series.types";
import { VodPlayer } from "@/features/player";
import { getEpisodeSubtitle } from "./EpisodeNavigation";

interface SeriesPlayerProps {
  playlistId: string;
  seriesTitle: string;
  episode: SeriesEpisode;
  initialPosition?: number;
  previousEpisode?: SeriesEpisode;
  nextEpisode?: SeriesEpisode;
  onBack: () => void;
  onPrevious: (episode: SeriesEpisode) => void;
  onNext: (episode: SeriesEpisode) => void;
}

export function SeriesPlayer({
  playlistId,
  seriesTitle,
  episode,
  initialPosition = 0,
  previousEpisode,
  nextEpisode,
  onBack,
  onPrevious,
  onNext,
}: SeriesPlayerProps) {
  const request: PlaybackRequest = {
    playlistId,
    mediaId: episode.id,
    mediaType: "series",
    streamFormat: null,
  };
  return (
    <VodPlayer
      request={request}
      title={seriesTitle}
      subtitle={getEpisodeSubtitle(episode)}
      initialPosition={initialPosition}
      canPrevious={Boolean(previousEpisode)}
      canNext={Boolean(nextEpisode)}
      onPrevious={
        previousEpisode ? () => onPrevious(previousEpisode) : undefined
      }
      onNext={nextEpisode ? () => onNext(nextEpisode) : undefined}
      onBack={onBack}
    />
  );
}

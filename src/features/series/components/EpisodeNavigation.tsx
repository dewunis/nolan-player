import type { SeriesEpisode } from "@/core/iptv/series.types";

export function getEpisodeLabel(episode: SeriesEpisode) {
  const number =
    episode.episodeNumber === null
      ? `#${episode.id}`
      : `E${String(episode.episodeNumber).padStart(2, "0")}`;
  return `S${String(episode.seasonNumber).padStart(2, "0")} ${number}`;
}

export function getEpisodeSubtitle(episode: SeriesEpisode) {
  return `${getEpisodeLabel(episode)} — ${episode.title}`;
}

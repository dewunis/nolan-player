import type { SeriesEpisode } from "@/core/iptv/series.types";

export function formatSeasonNumber(number: number): string {
  return `S${String(number).padStart(2, "0")}`;
}

export function formatEpisodeNumber(number: number): string {
  return `E${String(number).padStart(2, "0")}`;
}

export function formatEpisodeLabel(episode: SeriesEpisode): string {
  const season = formatSeasonNumber(episode.seasonNumber);

  if (episode.episodeNumber === null) {
    return `${season} · Épisode #${episode.id}`;
  }

  const number = formatEpisodeNumber(episode.episodeNumber);

  return `${season} ${number}`;
}

export function formatEpisodeDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }

  if (seconds < 60) {
    return `${Math.round(seconds)} s`;
  }

  const minutes = Math.floor(seconds / 60);

  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (remainingMinutes === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${remainingMinutes} min`;
}

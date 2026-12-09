import type { MediaType } from "./catalog.types";

export type PlaybackProgress = {
  playlistId: string;
  mediaType: MediaType;
  mediaId: number;
  parentSeriesId: number | null;
  positionSeconds: number | null;
  durationSeconds: number | null;
  completed: boolean;
  lastPlayedAt: number;
};

export type Favorite = {
  playlistId: string;
  mediaType: MediaType;
  mediaId: number;
  createdAt: number;
};

export type ActivityCounts = {
  liveRecent: number;
  movieRecent: number;
  seriesRecent: number;
  liveFavorites: number;
  movieFavorites: number;
  seriesFavorites: number;
};

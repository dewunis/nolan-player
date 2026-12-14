import type { CastMember } from "./cast.types";

export type SeriesDetailsRequest = {
  playlistId: string;
  seriesId: number;
};

export type SeriesEpisode = {
  id: number;
  seriesId: number;
  seasonNumber: number;
  episodeNumber: number | null;
  title: string;
  image: string | null;
  synopsis: string | null;
  durationSeconds: number | null;
  releaseDate: string | null;
  rating: number | null;
  containerExtension: string | null;
};

export type SeriesSeason = {
  number: number;
  title: string;
  poster: string | null;
  synopsis: string | null;
  releaseDate: string | null;
  episodes: SeriesEpisode[];
};

export type SeriesDetails = {
  id: number;
  title: string;
  originalTitle: string | null;
  poster: string | null;
  backdrops: string[];
  synopsis: string | null;
  genres: string[];
  cast: CastMember[];
  director: string | null;
  country: string | null;
  releaseDate: string | null;
  year: number | null;
  rating: number | null;
  trailerYoutubeId: string | null;
  categoryId: string | null;
  seasons: SeriesSeason[];
  totalEpisodes: number;
};

export type MovieDetailsRequest = {
  playlistId: string;
  movieId: number;
};

export type MovieDetails = {
  id: number;

  title: string;

  originalTitle: string | null;

  poster: string | null;

  backdrops: string[];

  synopsis: string | null;

  genres: string[];

  cast: string[];

  director: string | null;

  country: string | null;

  releaseDate: string | null;

  year: number | null;

  rating: number | null;

  durationSeconds: number | null;

  trailerYoutubeId: string | null;

  containerExtension: string | null;

  categoryId: string | null;
};

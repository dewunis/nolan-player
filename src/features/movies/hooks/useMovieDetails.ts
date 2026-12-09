import { useQuery } from "@tanstack/react-query";

import { usePlaylistStore } from "@/features/playlists";

import { movieRepository } from "@/infra/iptv/tauri-movie.repository";

import { movieQueryKeys } from "../queries/movie-query-keys";

const MOVIE_DETAILS_STALE_TIME = 30 * 60 * 1000;

const MOVIE_DETAILS_GC_TIME = 60 * 60 * 1000;

export function useMovieDetails(movieId: number | null) {
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  const isValidMovieId =
    movieId !== null && Number.isSafeInteger(movieId) && movieId > 0;

  const query = useQuery({
    queryKey: movieQueryKeys.details(playlistId ?? "", movieId),

    enabled: Boolean(playlistId) && isValidMovieId,

    queryFn: () => {
      if (!playlistId) {
        throw new Error("Aucune playlist sélectionnée.");
      }

      if (movieId === null || !Number.isSafeInteger(movieId) || movieId <= 0) {
        throw new Error("Identifiant de film invalide.");
      }

      return movieRepository.getDetails({
        playlistId,
        movieId,
      });
    },

    staleTime: MOVIE_DETAILS_STALE_TIME,

    gcTime: MOVIE_DETAILS_GC_TIME,

    refetchOnWindowFocus: false,

    retry: false,
  });

  return {
    ...query,

    movie: query.data ?? null,

    playlistId,

    movieId,
  };
}

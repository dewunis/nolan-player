import { invoke } from "@tauri-apps/api/core";

import type {
  MovieRepository,
} from "@/core/iptv/movie.repository";

import type {
  MovieDetails,
  MovieDetailsRequest,
} from "@/core/iptv/movie.types";

class TauriMovieRepository implements MovieRepository {
  async getDetails(
    request: MovieDetailsRequest,
  ): Promise<MovieDetails> {
    if (!request.playlistId.trim()) {
      throw new Error(
        "Aucune playlist sélectionnée.",
      );
    }

    if (
      !Number.isSafeInteger(request.movieId) ||
      request.movieId <= 0
    ) {
      throw new Error(
        "Identifiant de film invalide.",
      );
    }

    try {
      return await invoke<MovieDetails>(
        "get_movie_details",
        {
          request,
        },
      );
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "Impossible de récupérer les informations du film.",
      );
    }
  }
}

export const movieRepository: MovieRepository =
  new TauriMovieRepository();
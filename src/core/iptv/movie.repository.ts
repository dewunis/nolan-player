import type { MovieDetails, MovieDetailsRequest } from "./movie.types";

export interface MovieRepository {
  getDetails(request: MovieDetailsRequest): Promise<MovieDetails>;
}

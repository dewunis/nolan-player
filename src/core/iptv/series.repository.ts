import type { SeriesDetails, SeriesDetailsRequest } from "./series.types";

export interface SeriesRepository {
  getDetails(request: SeriesDetailsRequest): Promise<SeriesDetails>;
}

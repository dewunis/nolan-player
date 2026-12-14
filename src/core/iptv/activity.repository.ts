import type { MediaType } from "./catalog.types";
import type {
  ActivityCounts,
  Favorite,
  PlaybackProgress,
} from "./activity.types";

export interface ActivityRepository {
  getProgress(request: {
    playlistId: string;
    mediaType: MediaType;
    mediaId: number;
  }): Promise<PlaybackProgress | null>;
  getLatestSeriesProgress(request: {
    playlistId: string;
    seriesId: number;
  }): Promise<PlaybackProgress | null>;
  toggleFavorite(request: {
    playlistId: string;
    mediaType: MediaType;
    mediaId: number;
  }): Promise<boolean>;
  getFavorites(request: {
    playlistId: string;
    mediaType?: MediaType;
  }): Promise<Favorite[]>;
  deleteHistory(request: {
    playlistId: string;
    mediaType?: MediaType;
    mediaId?: number;
  }): Promise<void>;
  getCounts(playlistId: string): Promise<ActivityCounts>;
}

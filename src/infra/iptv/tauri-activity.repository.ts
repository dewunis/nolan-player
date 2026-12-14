import { invoke } from "@tauri-apps/api/core";
import type { ActivityRepository } from "@/core/iptv/activity.repository";
import type {
  ActivityCounts,
  Favorite,
  PlaybackProgress,
} from "@/core/iptv/activity.types";
import type { MediaType } from "@/core/iptv/catalog.types";

class TauriActivityRepository implements ActivityRepository {
  getProgress(request: {
    playlistId: string;
    mediaType: MediaType;
    mediaId: number;
  }) {
    return invoke<PlaybackProgress | null>("get_playback_progress", {
      playlistId: request.playlistId,
      mediaType: request.mediaType,
      mediaId: request.mediaId,
    });
  }
  getLatestSeriesProgress(request: { playlistId: string; seriesId: number }) {
    return invoke<PlaybackProgress | null>(
      "get_latest_series_progress",
      request,
    );
  }
  toggleFavorite(request: {
    playlistId: string;
    mediaType: MediaType;
    mediaId: number;
  }) {
    return invoke<boolean>("toggle_favorite", {
      playlistId: request.playlistId,
      mediaType: request.mediaType,
      mediaId: request.mediaId,
    });
  }
  getFavorites(request: { playlistId: string; mediaType?: MediaType }) {
    return invoke<Favorite[]>("get_favorites", {
      playlistId: request.playlistId,
      mediaType: request.mediaType ?? null,
    });
  }
  deleteHistory(request: {
    playlistId: string;
    mediaType?: MediaType;
    mediaId?: number;
  }) {
    return invoke<void>("delete_history", {
      playlistId: request.playlistId,
      mediaType: request.mediaType ?? null,
      mediaId: request.mediaId ?? null,
    });
  }
  getCounts(playlistId: string) {
    return invoke<ActivityCounts>("get_activity_counts", { playlistId });
  }
}

export const activityRepository: ActivityRepository =
  new TauriActivityRepository();

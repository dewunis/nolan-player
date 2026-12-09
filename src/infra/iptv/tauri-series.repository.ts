import { invoke } from "@tauri-apps/api/core";

import type { SeriesRepository } from "@/core/iptv/series.repository";

import type {
  SeriesDetails,
  SeriesDetailsRequest,
} from "@/core/iptv/series.types";

class TauriSeriesRepository implements SeriesRepository {
  async getDetails(request: SeriesDetailsRequest): Promise<SeriesDetails> {
    if (!request.playlistId.trim()) {
      throw new Error("Aucune playlist sélectionnée.");
    }

    if (!Number.isSafeInteger(request.seriesId) || request.seriesId <= 0) {
      throw new Error("Identifiant de série invalide.");
    }

    try {
      return await invoke<SeriesDetails>("get_series_details", {
        request,
      });
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "Impossible de récupérer les informations de la série.",
      );
    }
  }
}

export const seriesRepository: SeriesRepository = new TauriSeriesRepository();

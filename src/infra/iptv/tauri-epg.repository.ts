import { invoke } from "@tauri-apps/api/core";
import type { EpgProgram } from "@/core/iptv/epg.types";

export const epgRepository = {
  async getShortEpg(
    playlistId: string,
    streamId: number,
  ): Promise<EpgProgram[]> {
    return invoke<EpgProgram[]>("get_short_epg", {
      playlistId,
      streamId,
      limit: 10,
    });
  },
};

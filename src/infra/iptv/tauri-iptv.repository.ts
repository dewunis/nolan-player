import { invoke } from "@tauri-apps/api/core";

import type { IptvRepository } from "@/core/iptv/repository";

import type { IptvConnection, IptvSummary } from "@/core/iptv/types";

class TauriIptvRepository implements IptvRepository {
  async getSummary(connection: IptvConnection): Promise<IptvSummary> {
    try {
      return await invoke<IptvSummary>("get_iptv_summary", {
        playlistId: connection.playlistId,
        serverUrl: connection.serverUrl,
        username: connection.username,
      });
    } catch (error) {
      throw new Error(
        typeof error === "string"
          ? error
          : "Impossible de récupérer les données IPTV.",
      );
    }
  }
}

const iptvRepository = new TauriIptvRepository();

export { iptvRepository };

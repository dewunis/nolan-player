import { invoke } from "@tauri-apps/api/core";

import type { IptvRepository } from "@/core/iptv/repository";

import type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvSummary,
} from "@/core/iptv/types";

function normalizeError(error: unknown, fallback: string): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(typeof error === "string" ? error : fallback);
}

class TauriIptvRepository implements IptvRepository {
  async validateCredentials(
    credentials: IptvCredentials,
  ): Promise<IptvAccount> {
    try {
      return await invoke<IptvAccount>("validate_iptv_credentials", {
        serverUrl: credentials.serverUrl,
        username: credentials.username,
        password: credentials.password,
      });
    } catch (error) {
      throw normalizeError(
        error,
        "Impossible de vérifier les identifiants IPTV.",
      );
    }
  }

  async getSummary(connection: IptvConnection): Promise<IptvSummary> {
    try {
      return await invoke<IptvSummary>("get_iptv_summary", {
        playlistId: connection.playlistId,
      });
    } catch (error) {
      throw normalizeError(error, "Impossible de récupérer les données IPTV.");
    }
  }
}

const iptvRepository = new TauriIptvRepository();

export { iptvRepository };

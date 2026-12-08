import { invoke } from "@tauri-apps/api/core";

import type { IptvRepository } from "@/core/iptv/repository";

import type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvSummary,
  SyncProgress,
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

  async getSummary(connection: IptvConnection): Promise<IptvSummary | null> {
    try {
      return await invoke<IptvSummary | null>("get_iptv_summary", {
        playlistId: connection.playlistId,
      });
    } catch (error) {
      throw normalizeError(
        error,
        "Impossible de récupérer les données locales.",
      );
    }
  }

  async synchronize(playlistId: string): Promise<IptvSummary> {
    try {
      return await invoke<IptvSummary>("sync_playlist", { playlistId });
    } catch (error) {
      throw normalizeError(error, "Impossible de synchroniser la playlist.");
    }
  }

  async getSyncStatus(playlistId: string): Promise<SyncProgress> {
    try {
      return await invoke<SyncProgress>("get_sync_status", { playlistId });
    } catch (error) {
      throw normalizeError(error, "Impossible de récupérer la progression.");
    }
  }
}

const iptvRepository = new TauriIptvRepository();

export { iptvRepository };

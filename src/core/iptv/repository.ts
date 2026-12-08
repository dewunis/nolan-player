import type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvSummary,
  SyncProgress,
} from "./types";

interface IptvRepository {
  validateCredentials(credentials: IptvCredentials): Promise<IptvAccount>;

  getSummary(connection: IptvConnection): Promise<IptvSummary | null>;

  synchronize(playlistId: string): Promise<IptvSummary>;

  getSyncStatus(playlistId: string): Promise<SyncProgress>;
}

export type { IptvRepository };

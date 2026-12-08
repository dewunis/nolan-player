import type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvSummary,
} from "./types";

interface IptvRepository {
  validateCredentials(credentials: IptvCredentials): Promise<IptvAccount>;
  getSummary(connection: IptvConnection): Promise<IptvSummary>;
}

export type { IptvRepository };

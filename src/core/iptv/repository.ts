import type { IptvConnection, IptvSummary } from "./types";

interface IptvRepository {
  getSummary(connection: IptvConnection): Promise<IptvSummary>;
}

export type { IptvRepository };

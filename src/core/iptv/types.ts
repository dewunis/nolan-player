type IptvConnection = {
  playlistId: string;
  serverUrl: string;
  username: string;
};

type IptvAccount = {
  status: string;
  expiresAt: number | null;
};

type IptvStatistics = {
  channels: number;
  movies: number;
  series: number;
};

type IptvSummary = {
  account: IptvAccount;
  statistics: IptvStatistics;
};

export type { IptvConnection, IptvAccount, IptvStatistics, IptvSummary };

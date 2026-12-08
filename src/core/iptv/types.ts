type IptvConnection = {
  playlistId: string;
};

type IptvCredentials = {
  serverUrl: string;
  username: string;
  password: string;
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

export type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvStatistics,
  IptvSummary,
};

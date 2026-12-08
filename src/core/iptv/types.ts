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

type SyncStage =
  | "idle"
  | "authenticating"
  | "downloading"
  | "persisting"
  | "completed"
  | "failed";

type SyncProgress = {
  playlistId: string;
  stage: SyncStage;
  progress: number;
  message: string;
};

export type {
  IptvConnection,
  IptvCredentials,
  IptvAccount,
  IptvStatistics,
  IptvSummary,
  SyncStage,
  SyncProgress,
};

export type PlaybackMediaType = "live" | "movie" | "series";

export type StreamFormat = "ts" | "m3u8";

export type PlaybackStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "buffering"
  | "stopped"
  | "ended"
  | "error";

export interface PlaybackRequest {
  playlistId: string;
  mediaId: number;
  mediaType: PlaybackMediaType;
  streamFormat?: StreamFormat | null;
}

export interface PlaybackMedia {
  playlistId: string;
  mediaId: number;
  mediaType: PlaybackMediaType;
  title: string;
}

export interface PlaybackError {
  code: number | null;
  message: string;
}

export interface PlaybackSnapshot {
  initialized: boolean;

  status: PlaybackStatus;

  media: PlaybackMedia | null;

  paused: boolean;

  buffering: boolean;

  volume: number | null;

  muted: boolean | null;

  position: number | null;

  duration: number | null;

  seekable: boolean | null;

  speed: number | null;

  error: PlaybackError | null;

  revision: number;
}

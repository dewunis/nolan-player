import type { PlaybackRequest, PlaybackSnapshot } from "./types";

export type PlaybackSnapshotListener = (snapshot: PlaybackSnapshot) => void;

export type Unsubscribe = () => void;

export interface PlayerRepository {
  load(request: PlaybackRequest): Promise<void>;

  play(): Promise<void>;

  pause(): Promise<void>;

  stop(): Promise<void>;

  setVolume(volume: number): Promise<void>;

  setMute(muted: boolean): Promise<void>;

  selectAudioTrack(trackId: number): Promise<void>;

  selectSubtitleTrack(trackId: number | null): Promise<void>;

  seekAbsolute(position: number): Promise<void>;

  seekRelative(offset: number): Promise<void>;

  setSpeed(speed: number): Promise<void>;

  getSnapshot(): Promise<PlaybackSnapshot>;

  subscribe(listener: PlaybackSnapshotListener): Promise<Unsubscribe>;

  shutdown(): Promise<void>;
}

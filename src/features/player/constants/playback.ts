export const DEFAULT_SEEK_STEP = 10;

export const DEFAULT_PLAYBACK_SPEED = 1;

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

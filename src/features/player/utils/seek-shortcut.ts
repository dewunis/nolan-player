import { DEFAULT_SEEK_STEP } from "../constants/playback";

export function getSeekShortcutOffset(key: string): number | null {
  switch (key.toLowerCase()) {
    case "arrowleft":
      return -DEFAULT_SEEK_STEP;

    case "arrowright":
      return DEFAULT_SEEK_STEP;

    default:
      return null;
  }
}

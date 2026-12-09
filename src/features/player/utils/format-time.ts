export function formatTime(
  seconds: number | null | undefined,
  forceHours = false,
): string {
  const totalSeconds =
    typeof seconds === "number" && Number.isFinite(seconds)
      ? Math.max(0, Math.floor(seconds))
      : 0;

  const hours = Math.floor(totalSeconds / 3600);

  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const remainingSeconds = totalSeconds % 60;

  const formattedMinutes = String(minutes).padStart(2, "0");

  const formattedSeconds = String(remainingSeconds).padStart(2, "0");

  if (hours > 0 || forceHours) {
    const formattedHours = String(hours).padStart(2, "0");

    return `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
  }

  return `${formattedMinutes}:${formattedSeconds}`;
}

export function formatRemainingTime(
  position: number | null,
  duration: number | null,
  forceHours = false,
): string | null {
  if (
    position === null ||
    duration === null ||
    !Number.isFinite(position) ||
    !Number.isFinite(duration) ||
    position < 0 ||
    duration < 0
  ) {
    return null;
  }

  const remaining = Math.max(0, duration - position);

  return `-${formatTime(remaining, forceHours)}`;
}

export function formatPlaybackSpeed(speed: number): string {
  return `${speed}x`;
}

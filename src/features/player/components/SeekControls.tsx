import { RotateCcw, RotateCw } from "lucide-react";

import { DEFAULT_SEEK_STEP } from "../constants/playback";

import type { usePlaybackControls } from "../hooks/usePlaybackControls";

import { PlayerControlButton } from "./PlayerControlButton";

interface SeekControlsProps {
  controls: ReturnType<typeof usePlaybackControls>;
  disabled?: boolean;
}

export function SeekControls({
  controls,
  disabled = false,
}: SeekControlsProps) {
  if (!controls.canSeek) {
    return null;
  }

  const isDisabled =
    disabled || controls.isSubmitting;

  return (
    <div className="flex shrink-0 items-center gap-1">
      <PlayerControlButton
        icon={RotateCcw}
        label={`Reculer de ${DEFAULT_SEEK_STEP} secondes`}
        disabled={isDisabled}
        onClick={() => {
          void controls.seekBackward();
        }}
      />

      <PlayerControlButton
        icon={RotateCw}
        label={`Avancer de ${DEFAULT_SEEK_STEP} secondes`}
        disabled={isDisabled}
        onClick={() => {
          void controls.seekForward();
        }}
      />
    </div>
  );
}
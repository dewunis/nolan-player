import { Slider } from "@/components/ui/slider";

import { cn } from "@/lib/utils";

import type { usePlaybackControls } from "../hooks/usePlaybackControls";

interface PlayerTimelineProps {
  controls: ReturnType<typeof usePlaybackControls>;
  disabled?: boolean;
  className?: string;
}

export function PlayerTimeline({
  controls,
  disabled = false,
  className,
}: PlayerTimelineProps) {
  if (!controls.hasTimeline || controls.duration === null) {
    return null;
  }

  const duration = controls.duration;

  const position = Math.min(
    duration,
    Math.max(0, controls.displayPosition),
  );

  const isDisabled =
    disabled ||
    !controls.canUseTimeline ||
    controls.isSubmitting;

  function handleValueChange(
    value: number | readonly number[],
  ) {
    const nextPosition =
      typeof value === "number" ? value : value[0];

    if (
      typeof nextPosition !== "number" ||
      !Number.isFinite(nextPosition)
    ) {
      return;
    }

    controls.previewSeek(nextPosition);
  }

  function handleValueCommitted(
    value: number | readonly number[],
  ) {
    const nextPosition =
      typeof value === "number" ? value : value[0];

    if (
      typeof nextPosition !== "number" ||
      !Number.isFinite(nextPosition)
    ) {
      controls.cancelSeek();
      return;
    }

    void controls.commitSeek(nextPosition);
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-1",
        className,
      )}
      onPointerCancel={controls.cancelSeek}
    >
      <Slider
        min={0}
        max={duration}
        step={0.1}
        value={[position]}
        disabled={isDisabled}
        onValueChange={handleValueChange}
        onValueCommitted={handleValueCommitted}
        aria-label="Position de lecture"
        className="w-full"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs tabular-nums opacity-80">
          {controls.elapsedLabel}
        </span>

        {controls.isSeeking && (
          <span
            role="status"
            className="text-xs opacity-60"
          >
            Navigation...
          </span>
        )}

        <span className="text-xs tabular-nums opacity-80">
          {controls.durationLabel}
        </span>
      </div>
    </div>
  );
}
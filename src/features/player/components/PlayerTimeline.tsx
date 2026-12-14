import { useState, type PointerEvent } from "react";

import { Slider } from "@/components/ui/slider";

import { cn } from "@/lib/utils";

import type { usePlaybackControls } from "../hooks/usePlaybackControls";
import { formatTime } from "../utils/format-time";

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
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);

  if (!controls.hasTimeline || controls.duration === null) {
    return null;
  }

  const duration = controls.duration;

  const position = Math.min(duration, Math.max(0, controls.displayPosition));

  const isDisabled =
    disabled || !controls.canUseTimeline || controls.isSubmitting;

  function handleValueChange(value: number | readonly number[]) {
    const nextPosition = typeof value === "number" ? value : value[0];

    if (typeof nextPosition !== "number" || !Number.isFinite(nextPosition)) {
      return;
    }

    controls.previewSeek(nextPosition);
  }

  function handleValueCommitted(value: number | readonly number[]) {
    const nextPosition = typeof value === "number" ? value : value[0];

    if (typeof nextPosition !== "number" || !Number.isFinite(nextPosition)) {
      controls.cancelSeek();
      return;
    }

    void controls.commitSeek(nextPosition);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (isDisabled || bounds.width <= 0) return;
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );

    setHoverPosition(Math.floor(ratio * duration));
  }

  return (
    <div
      className={cn("relative flex w-full min-w-0 flex-col gap-1", className)}
      onPointerCancel={controls.cancelSeek}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHoverPosition(null)}
    >
      {hoverPosition !== null && !isDisabled && (
        <span
          className="pointer-events-none absolute bottom-full z-10 mb-2 -translate-x-1/2 rounded-md bg-black/85 px-2 py-1 text-xs tabular-nums text-white shadow-md"
          style={{
            left: `clamp(36px, ${(hoverPosition / duration) * 100}%, calc(100% - 36px))`,
          }}
        >
          {formatTime(hoverPosition, duration >= 3600)}
        </span>
      )}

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
          <span role="status" className="text-xs opacity-60">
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

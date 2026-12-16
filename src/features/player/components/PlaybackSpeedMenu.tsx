import { Gauge } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { DEFAULT_PLAYBACK_SPEED, PLAYBACK_SPEEDS } from "../constants/playback";

import type { usePlaybackControls } from "../hooks/usePlaybackControls";

interface PlaybackSpeedMenuProps {
  controls: ReturnType<typeof usePlaybackControls>;
  disabled?: boolean;
}

export function PlaybackSpeedMenu({
  controls,
  disabled = false,
}: PlaybackSpeedMenuProps) {
  const { t } = useTranslation();
  if (!controls.canSetSpeed) {
    return null;
  }

  function handleSpeedChange(value: string) {
    const speed = Number(value);

    if (!PLAYBACK_SPEEDS.some((item) => item === speed)) {
      return;
    }

    if (speed === controls.speed) {
      return;
    }

    void controls.changeSpeed(speed);
  }

  return (
    <>
      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <DropdownMenuLabel>
          <div className="flex items-center gap-2">
            <Gauge className="size-4" />

            <span>{t("player:speed")}</span>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuRadioGroup
          value={String(controls.speed)}
          onValueChange={handleSpeedChange}
        >
          {PLAYBACK_SPEEDS.map((speed) => (
            <DropdownMenuRadioItem
              key={speed}
              value={String(speed)}
              disabled={disabled || controls.isSubmitting}
              closeOnClick={false}
            >
              {speed === DEFAULT_PLAYBACK_SPEED
                ? `${speed}x (${t("player:normal")})`
                : `${speed}x`}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </>
  );
}

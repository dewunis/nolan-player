import { useState } from "react";
import { Pause, Play, PictureInPicture, X } from "lucide-react";
import { pipService } from "@/infra/player/tauri-pip.service";
import { overlayService } from "@/infra/player/tauri-overlay.service";
import { usePlayer } from "../hooks/usePlayer";
import { usePictureInPicture } from "../hooks/usePictureInPicture";
import { PlayerControlButton } from "./PlayerControlButton";
import { VolumeControl } from "./VolumeControl";
import { useTranslation } from "react-i18next";

export function PipControls() {
  const { t } = useTranslation();
  const player = usePlayer();
  const pip = usePictureInPicture();
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const needsReload = ["stopped", "ended", "error"].includes(player.status);

  async function run(operation: () => Promise<unknown>) {
    setError(null);
    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div
      className="absolute inset-0 flex cursor-move flex-col justify-between text-white"
      onPointerDown={(event) => {
        if (
          event.button !== 0 ||
          !(event.target instanceof Element) ||
          event.target.closest(
            "button, input, [role=slider], [data-pip-controls]",
          )
        )
          return;
        event.preventDefault();
        void run(() => pipService.startDragging());
      }}
    >
      <div className="flex items-center justify-end">
        <div className="h-10 flex-1 cursor-move" aria-hidden="true" />
        <div className="rounded-lg bg-black/70">
          <PlayerControlButton
            icon={X}
            label={t("player:closePip")}
            tooltipSide="bottom"
            disabled={closing || pip.isPending}
            onClick={() => {
              setClosing(true);
              void run(async () => {
                await player.stop();
                await pipService.restore();
              }).finally(() => setClosing(false));
            }}
          />
        </div>
      </div>
      {(error || pip.error || player.commandError) && (
        <p role="alert" className="rounded-lg bg-black/80 p-2 text-xs">
          {error ?? pip.error ?? player.commandError}
        </p>
      )}
      <div
        data-pip-controls
        className="mb-6 flex cursor-default items-center justify-between rounded-lg bg-black/70 px-1"
      >
        <PlayerControlButton
          icon={player.snapshot.paused || needsReload ? Play : Pause}
          label={
            player.snapshot.paused || needsReload
              ? t("player:play")
              : t("player:pause")
          }
          disabled={!player.connected || (!player.canControl && !needsReload)}
          onClick={() =>
            void run(() =>
              needsReload ? overlayService.reload() : player.togglePlay(),
            )
          }
        />
        <VolumeControl
          volume={player.volume ?? 100}
          muted={player.muted ?? false}
          disabled={!player.snapshot.initialized}
          onVolumeChange={player.setVolume}
          onMuteChange={player.setMute}
        />
        <PlayerControlButton
          icon={PictureInPicture}
          label={t("player:restorePip")}
          disabled={pip.isPending || closing}
          onClick={() => void pip.restore()}
        />
      </div>
    </div>
  );
}

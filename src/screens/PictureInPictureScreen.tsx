import {
    Pause,
    Play,
    PictureInPicture,
    Square,
} from "lucide-react";

import {
    PlayerControlButton,
    VolumeControl,
    usePlayer,
} from "@/features/player";

import {
    usePictureInPicture,
} from "@/features/player/hooks/usePictureInPicture";

import {
    overlayService,
} from "@/infra/player/tauri-overlay.service";

export function PictureInPictureScreen() {
    const player = usePlayer();

    const pip = usePictureInPicture();

    const needsReload =
        player.status === "stopped" ||
        player.status === "ended" ||
        player.status === "error";

    function handlePlayback() {
        if (needsReload) {
            void overlayService.reload().catch(console.error);

            return;
        }

        void player.togglePlay().catch(console.error);
    }

    function handleStop() {
        void player.stop().catch(console.error);
    }

    return (
        <main className="flex h-dvh w-full flex-col overflow-hidden bg-black text-white">

            {/* Native HWND video area */}
            <div className="min-h-0 flex-1 bg-black" />

            {/* Compact playback controls */}
            <div
                className="flex h-14 shrink-0 items-center justify-between gap-1 border-t border-white/10 bg-zinc-950 px-2"
                title={pip.error ?? player.commandError ?? undefined}
            >
                <div className="flex shrink-0 items-center">
                    <PlayerControlButton
                        icon={
                            player.snapshot.paused || needsReload
                                ? Play
                                : Pause
                        }
                        label={
                            player.snapshot.paused || needsReload
                                ? "Lire"
                                : "Pause"
                        }
                        disabled={
                            !player.connected ||
                            (!player.canControl && !needsReload)
                        }
                        onClick={handlePlayback}
                    />

                    <PlayerControlButton
                        icon={Square}
                        label="Arrêter"
                        disabled={!player.canControl}
                        onClick={handleStop}
                    />
                </div>

                <VolumeControl
                    volume={player.volume ?? 100}
                    muted={player.muted ?? false}
                    disabled={!player.snapshot.initialized}
                    onVolumeChange={player.setVolume}
                    onMuteChange={player.setMute}
                />

                <PlayerControlButton
                    icon={PictureInPicture}
                    label="Revenir dans Nolan Player"
                    disabled={pip.isPending}
                    onClick={() => {
                        void pip.restore();
                    }}
                />
            </div>
        </main>
    );
}
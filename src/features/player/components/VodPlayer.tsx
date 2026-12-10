import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { PlaybackRequest } from "@/core/player/types";
import { NativeVideoSurface } from "./NativeVideoSurface";
import { PlayerControls } from "./PlayerControls";
import { useFullscreen } from "../hooks/useFullscreen";
import { usePictureInPicture } from "../hooks/usePictureInPicture";
import { usePlayerOverlay } from "../hooks/usePlayerOverlay";
import { usePlayerShortcuts } from "../hooks/usePlayerShortcuts";
import { useMediaPlayback } from "../hooks/useMediaPlayback";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";
import { pipService } from "@/infra/player/tauri-pip.service";
import { playerRepository } from "@/infra/player/tauri-player.repository";
import { VodPlayerHeader } from "./VodPlayerHeader";
import { VodPlaybackStatus } from "./VodPlaybackStatus";

export interface VodPlayerProps { request: PlaybackRequest; title: string; subtitle: string; initialPosition?: number; onBack: () => void; onPrevious?: () => void; onNext?: () => void; canPrevious?: boolean; canNext?: boolean; }

export function VodPlayer({ request, title, subtitle, initialPosition = 0, onBack, onPrevious, onNext, canPrevious = false, canNext = false }: VodPlayerProps) {
  const [surfaceReady, setSurfaceReady] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const transitioningRef = useRef(false);
  const fullscreen = useFullscreen();
  const pip = usePictureInPicture();
  const playback = useMediaPlayback({ request, surfaceReady });
  const resumeKey = `${request.playlistId}:${request.mediaType}:${request.mediaId}`;
  const appliedResume = useRef<string | null>(null);
  const overlay = usePlayerOverlay({ enabled: surfaceReady && playback.connected && playback.isCurrentMedia && !pip.isActive, onReload: playback.retry });
  usePlayerShortcuts({ enabled: playback.connected && playback.isCurrentMedia && !pip.isActive && !transitioning });

  useEffect(() => {
    if (initialPosition <= 0 || !Number.isFinite(initialPosition) || appliedResume.current === resumeKey || !playback.isCurrentMedia || playback.snapshot.seekable !== true || !["ready", "playing", "paused"].includes(playback.snapshot.status)) return;
    appliedResume.current = resumeKey;
    void playerRepository.seekAbsolute(initialPosition).catch(() => { appliedResume.current = null; });
  }, [initialPosition, playback.isCurrentMedia, playback.snapshot.seekable, playback.snapshot.status, resumeKey]);

  useEffect(() => () => { void fullscreenService.isFullscreen().then((active) => active ? fullscreenService.setFullscreen(false) : undefined).catch(console.error); }, []);

  async function transition(operation: () => Promise<void>) {
    if (transitioningRef.current) return;
    transitioningRef.current = true; setTransitioning(true); setTransitionError(null);
    try { await operation(); } catch (error) { setTransitionError(error instanceof Error ? error.message : String(error)); }
    finally { transitioningRef.current = false; setTransitioning(false); }
  }
  const handleBack = () => void transition(async () => { if (await pipService.isActive()) await pipService.restore(); if (await fullscreenService.isFullscreen()) await fullscreenService.setFullscreen(false); onBack(); });
  const handlePictureInPicture = () => void transition(async () => { if (await fullscreenService.isFullscreen()) await fullscreenService.setFullscreen(false); await pipService.open(); });
  const handleFullscreen = () => { if (!transitioning && !fullscreen.isPending && !pip.isActive) void fullscreen.toggle(); };
  const isFullscreen = fullscreen.isFullscreen;
  const isTransitioning = transitioning || fullscreen.isPending || pip.isPending;
  const error = playback.error ?? transitionError ?? fullscreen.error ?? pip.error ?? null;
  const showFallbackControls = !pip.isActive && Boolean(overlay.error);

  return <div className={cn("flex h-full min-h-0 min-w-0 flex-col overflow-hidden", isFullscreen ? "bg-black" : "bg-background")}>
    {!isFullscreen && <VodPlayerHeader title={title} subtitle={subtitle} disabled={!playback.isCurrentMedia || playback.isLoading || isTransitioning || pip.isActive} canPrevious={canPrevious} canNext={canNext} onPrevious={onPrevious} onNext={onNext} onBack={handleBack} onFullscreen={handleFullscreen} />}
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", isFullscreen ? "gap-0" : "gap-3 p-4")}>
      <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center"><NativeVideoSurface enabled className={cn("h-full w-full aspect-auto", isFullscreen ? "rounded-none" : "rounded-xl")} onReadyChange={setSurfaceReady} /></div>
      {showFallbackControls && <div className="shrink-0 rounded-xl border bg-card p-3"><PlayerControls isLive={false} isCurrentMedia={playback.isCurrentMedia} isLoading={playback.isLoading || isTransitioning} isFullscreen={isFullscreen} onReload={playback.retry} onPictureInPicture={handlePictureInPicture} onFullscreen={handleFullscreen} /></div>}
      {!isFullscreen && <div className="h-12 shrink-0 overflow-y-auto" aria-live="polite"><VodPlaybackStatus isLoading={playback.isLoading} isBuffering={playback.isBuffering} isPaused={playback.isPaused} isEnded={playback.isEnded} error={error} onRetry={playback.retry} /></div>}
    </div>
  </div>;
}

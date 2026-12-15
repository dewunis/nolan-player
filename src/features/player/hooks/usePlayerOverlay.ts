import { useEffect, useState } from "react";
import { overlayService } from "@/infra/player/tauri-overlay.service";
import { usePictureInPicture } from "./usePictureInPicture";

interface UsePlayerOverlayOptions {
  enabled: boolean;
  onReload: () => void;
}

const SYNC_INTERVAL = 50;

export function usePlayerOverlay({
  enabled,
  onReload,
}: UsePlayerOverlayOptions) {
  const [error, setError] = useState<string | null>(null);
  const { isActive: pipActive } = usePictureInPicture();

  useEffect(() => {
    let disposed = false;

    let unsubscribe: (() => void) | undefined;

    async function subscribe() {
      try {
        const cleanup = await overlayService.onReload(onReload);

        if (disposed) {
          cleanup();
          return;
        }

        unsubscribe = cleanup;
      } catch (error) {
        console.error("[PlayerOverlay] Listener failed:", error);
      }
    }

    void subscribe();

    return () => {
      disposed = true;

      unsubscribe?.();
    };
  }, [onReload]);

  useEffect(() => {
    // The PiP WebView owns synchronization while it is active, even when the
    // main window is minimized or its timers are throttled.
    if (pipActive) return;
    if (!enabled) {
      void overlayService.synchronize(false).catch(console.error);

      return;
    }

    let disposed = false;
    let updating = false;

    async function synchronize() {
      if (disposed || updating) {
        return;
      }

      updating = true;

      try {
        // Native code checks the active host (main window or PiP), including
        // minimization and foreground ownership.
        await overlayService.synchronize(true);

        if (!disposed) {
          setError(null);
        }
      } catch (error) {
        if (!disposed) {
          setError(error instanceof Error ? error.message : String(error));
        }
      } finally {
        updating = false;
      }
    }

    function handleVisibilityChange() {
      void synchronize();
    }

    void synchronize();

    const intervalId = window.setInterval(synchronize, SYNC_INTERVAL);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      disposed = true;

      window.clearInterval(intervalId);

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      void overlayService.synchronize(false).catch(console.error);
    };
  }, [enabled, pipActive]);

  return { error };
}

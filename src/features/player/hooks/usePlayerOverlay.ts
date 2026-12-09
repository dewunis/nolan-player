import { useEffect, useState } from "react";
import { overlayService } from "@/infra/player/tauri-overlay.service";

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
        await overlayService.synchronize(
          document.visibilityState === "visible",
        );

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
      if (document.visibilityState === "hidden") {
        void overlayService.synchronize(false).catch(console.error);

        return;
      }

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
  }, [enabled]);

  return { error };
}

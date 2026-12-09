import { useCallback, useEffect, useRef, useState } from "react";
import { fullscreenService } from "@/infra/player/tauri-fullscreen.service";

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isPending, setIsPending] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const pendingRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    let eventReceived = false;

    let unsubscribe: (() => void) | undefined;

    async function initialize() {
      try {
        const cleanup = await fullscreenService.subscribe((fullscreen) => {
          eventReceived = true;

          if (!disposed) {
            setIsFullscreen(fullscreen);
          }
        });

        if (disposed) {
          cleanup();
          return;
        }

        unsubscribe = cleanup;

        const fullscreen = await fullscreenService.isFullscreen();

        if (!disposed && !eventReceived) {
          setIsFullscreen(fullscreen);
        }
      } catch (error) {
        if (!disposed) {
          setError(error instanceof Error ? error.message : String(error));
        }
      }
    }

    void initialize();

    return () => {
      disposed = true;

      unsubscribe?.();
    };
  }, []);

  const setFullscreen = useCallback(async (fullscreen: boolean) => {
    if (pendingRef.current) {
      return;
    }

    pendingRef.current = true;

    setIsPending(true);
    setError(null);

    try {
      await fullscreenService.setFullscreen(fullscreen);

      setIsFullscreen(fullscreen);
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      pendingRef.current = false;

      setIsPending(false);
    }
  }, []);

  const enter = useCallback(() => setFullscreen(true), [setFullscreen]);

  const exit = useCallback(() => setFullscreen(false), [setFullscreen]);

  const toggle = useCallback(
    () => setFullscreen(!isFullscreen),
    [isFullscreen, setFullscreen],
  );

  return {
    isFullscreen,
    isPending,
    error,

    enter,
    exit,
    toggle,
  };
}

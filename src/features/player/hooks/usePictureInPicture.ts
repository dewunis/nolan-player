import { useCallback, useEffect, useRef, useState } from "react";

import { pipService } from "@/infra/player/tauri-pip.service";

export function usePictureInPicture() {
  const [isActive, setIsActive] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    let eventReceived = false;

    let unsubscribe: (() => void) | undefined;

    async function initialize() {
      try {
        const cleanup = await pipService.subscribe((active) => {
          eventReceived = true;

          if (!disposed) {
            setIsActive(active);
          }
        });

        if (disposed) {
          cleanup();

          return;
        }

        unsubscribe = cleanup;

        const active = await pipService.isActive();

        if (!disposed && !eventReceived) {
          setIsActive(active);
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

  const execute = useCallback(async (operation: () => Promise<void>) => {
    if (pendingRef.current) {
      return;
    }

    pendingRef.current = true;

    setIsPending(true);
    setError(null);

    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      pendingRef.current = false;

      setIsPending(false);
    }
  }, []);

  const open = useCallback(() => execute(() => pipService.open()), [execute]);

  const restore = useCallback(
    () => execute(() => pipService.restore()),
    [execute],
  );

  return {
    isActive,
    isPending,
    error,
    open,
    restore,
  };
}

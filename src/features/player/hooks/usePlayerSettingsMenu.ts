import { useCallback, useEffect, useRef, useState } from "react";

import { overlayMenuService } from "@/infra/player/tauri-overlay-menu.service";

import { usePlayerStore } from "../stores/usePlayerStore";

interface UsePlayerSettingsMenuOptions {
  nativeOverlay: boolean;
  enabled: boolean;
  mediaKey: string | null;
}

export function usePlayerSettingsMenu({
  nativeOverlay,
  enabled,
  mediaKey,
}: UsePlayerSettingsMenuOptions) {
  const [open, setOpen] = useState(false);

  const [opening, setOpening] = useState(false);

  const desiredOpenRef = useRef(false);

  const generationRef = useRef(0);

  const previousMediaKeyRef = useRef(mediaKey);

  const setCommandError = usePlayerStore((state) => state.setCommandError);

  const reportError = useCallback(
    (error: unknown) => {
      setCommandError(
        error instanceof Error
          ? error.message
          : "Impossible d'afficher les paramètres.",
      );
    },
    [setCommandError],
  );

  const close = useCallback(() => {
    if (!desiredOpenRef.current) {
      return;
    }

    desiredOpenRef.current = false;

    generationRef.current += 1;

    setOpen(false);
    setOpening(false);

    if (nativeOverlay) {
      void overlayMenuService.setOpen(false).catch(reportError);
    }
  }, [nativeOverlay, reportError]);

  const handleOpenChange = useCallback(
    async (nextOpen: boolean): Promise<void> => {
      if (!nextOpen) {
        close();

        return;
      }

      if (!enabled || desiredOpenRef.current) {
        return;
      }

      desiredOpenRef.current = true;

      const generation = ++generationRef.current;

      setCommandError(null);

      if (!nativeOverlay) {
        setOpen(true);

        return;
      }

      setOpening(true);

      try {
        await overlayMenuService.setOpen(true);

        if (generation !== generationRef.current || !desiredOpenRef.current) {
          return;
        }

        setOpen(true);
      } catch (error) {
        if (generation !== generationRef.current) {
          return;
        }

        desiredOpenRef.current = false;

        setOpen(false);

        reportError(error);
      } finally {
        if (generation === generationRef.current) {
          setOpening(false);
        }
      }
    },
    [enabled, nativeOverlay, close, reportError, setCommandError],
  );

  useEffect(() => {
    if (!enabled) {
      close();
    }
  }, [enabled, close]);

  useEffect(() => {
    if (previousMediaKeyRef.current !== mediaKey) {
      previousMediaKeyRef.current = mediaKey;

      close();
    }
  }, [mediaKey, close]);

  useEffect(() => {
    if (!nativeOverlay) {
      return;
    }

    let disposed = false;

    let unlisten: (() => void) | undefined;

    function handleNativeClose() {
      if (disposed) {
        return;
      }

      desiredOpenRef.current = false;

      generationRef.current += 1;

      setOpen(false);
      setOpening(false);
    }

    function handleBlur() {
      close();
    }

    window.addEventListener("blur", handleBlur);

    void overlayMenuService
      .onClosed(handleNativeClose)
      .then((unsubscribe) => {
        if (disposed) {
          unsubscribe();

          return;
        }

        unlisten = unsubscribe;
      })
      .catch((error) => {
        if (!disposed) {
          reportError(error);
        }
      });

    return () => {
      disposed = true;

      window.removeEventListener("blur", handleBlur);

      unlisten?.();

      generationRef.current += 1;

      if (desiredOpenRef.current) {
        desiredOpenRef.current = false;

        void overlayMenuService.setOpen(false).catch(console.error);
      }
    };
  }, [nativeOverlay, close, reportError]);

  return {
    open,
    opening,
    close,
    onOpenChange: handleOpenChange,
  };
}

import { useEffect, useRef, useState } from "react";

import {
  surfaceService,
  type SurfaceBounds,
} from "@/infra/player/tauri-surface.service";

function sameBounds(
  previous: SurfaceBounds | null,
  next: SurfaceBounds,
): boolean {
  return (
    previous !== null &&
    previous.x === next.x &&
    previous.y === next.y &&
    previous.width === next.width &&
    previous.height === next.height &&
    previous.scaleFactor === next.scaleFactor
  );
}

export function useNativeVideoSurface(enabled: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = containerRef.current;

    setIsReady(false);
    setError(null);

    if (!element || !enabled) {
      return;
    }

    let disposed = false;
    let updating = false;
    let pending = false;
    let hidden = true;
    let frameId = 0;

    let previousBounds: SurfaceBounds | null = null;

    async function synchronize() {
      if (disposed) {
        return;
      }

      if (updating) {
        pending = true;
        return;
      }

      updating = true;

      try {
        const rect = element!.getBoundingClientRect();

        const visible =
          document.visibilityState === "visible" &&
          !document.querySelector(
            '[data-slot="alert-dialog-content"][data-open]',
          ) &&
          rect.width > 0 &&
          rect.height > 0 &&
          rect.top >= -1 &&
          rect.left >= -1 &&
          rect.bottom <= window.innerHeight + 1 &&
          rect.right <= window.innerWidth + 1;

        if (!visible) {
          if (!hidden) {
            await surfaceService.hide();

            hidden = true;
            previousBounds = null;
          }

          return;
        }

        const bounds: SurfaceBounds = {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          scaleFactor: window.devicePixelRatio,
        };

        if (!hidden && sameBounds(previousBounds, bounds)) {
          return;
        }

        await surfaceService.update(bounds);

        if (disposed) {
          return;
        }

        previousBounds = bounds;
        hidden = false;

        setError(null);
        setIsReady(true);
      } catch (error) {
        previousBounds = null;

        if (!disposed) {
          setError(error instanceof Error ? error.message : String(error));
        }
      } finally {
        updating = false;

        if (pending && !disposed) {
          pending = false;
          schedule();
        }
      }
    }

    function schedule() {
      if (disposed) {
        return;
      }

      cancelAnimationFrame(frameId);

      frameId = requestAnimationFrame(() => {
        void synchronize();
      });
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        cancelAnimationFrame(frameId);
        void synchronize();
      } else {
        schedule();
      }
    }

    const observer = new ResizeObserver(schedule);

    // HTML dialogs cannot cover a native HWND. Hide only the surface while
    // a confirmation is open; keep the playback session and readiness intact.
    const dialogObserver = new MutationObserver((mutations) => {
      const selector = '[data-slot="alert-dialog-content"]';
      if (
        mutations.some((mutation) => {
          if (mutation.type === "attributes") {
            return (
              mutation.target instanceof Element &&
              mutation.target.matches(selector)
            );
          }
          return [...mutation.addedNodes, ...mutation.removedNodes].some(
            (node) =>
              node instanceof Element &&
              (node.matches(selector) || node.querySelector(selector)),
          );
        })
      )
        schedule();
    });
    dialogObserver.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-open", "data-closed"],
    });

    observer.observe(element);

    if (element.parentElement) {
      observer.observe(element.parentElement);
    }

    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    schedule();

    return () => {
      disposed = true;

      observer.disconnect();
      dialogObserver.disconnect();

      cancelAnimationFrame(frameId);

      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);

      document.removeEventListener("visibilitychange", handleVisibilityChange);

      void surfaceService.hide().catch((error) => {
        console.error("[NativeSurface]", error);
      });
    };
  }, [enabled]);

  return {
    containerRef,
    isReady,
    error,
  };
}

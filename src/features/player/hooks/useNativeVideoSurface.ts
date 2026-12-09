import { useEffect, useRef, useState } from "react";

import {
  surfaceService,
  type SurfaceBounds,
} from "@/infra/player/tauri-surface.service";

export function useNativeVideoSurface(enabled: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = containerRef.current;

    if (!element || !enabled) {
      return;
    }

    let disposed = false;
    let frameId = 0;
    let updating = false;
    let hidden = true;

    let previousBounds: SurfaceBounds | null = null;

    function sameBounds(a: SurfaceBounds | null, b: SurfaceBounds): boolean {
      if (!a) {
        return false;
      }

      return (
        a.x === b.x &&
        a.y === b.y &&
        a.width === b.width &&
        a.height === b.height &&
        a.scaleFactor === b.scaleFactor
      );
    }

    async function synchronize() {
      if (disposed || updating) {
        return;
      }

      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();

      const visible =
        document.visibilityState === "visible" &&
        rect.width > 0 &&
        rect.height > 0 &&
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= window.innerHeight &&
        rect.right <= window.innerWidth;

      updating = true;

      try {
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

        previousBounds = bounds;
        hidden = false;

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

    function tick() {
      if (disposed) {
        return;
      }

      void synchronize();

      frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;

      cancelAnimationFrame(frameId);

      void surfaceService.hide().catch((error) => {
        console.error("[NativeSurface]", error);
      });
    };
  }, [enabled]);

  return {
    containerRef,
    error,
  };
}

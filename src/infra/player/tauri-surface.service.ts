import { invoke } from "@tauri-apps/api/core";

export interface SurfaceBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleFactor: number;
}

class TauriSurfaceService {
  private queue: Promise<void> = Promise.resolve();

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const result = this.queue.then(operation);

    this.queue = result.catch(() => undefined);

    return result;
  }

  update(bounds: SurfaceBounds): Promise<void> {
    return this.enqueue(() =>
      invoke<void>("player_surface_update", {
        bounds,
      }),
    );
  }

  hide(): Promise<void> {
    return this.enqueue(() => invoke<void>("player_surface_hide"));
  }
}

export const surfaceService = new TauriSurfaceService();

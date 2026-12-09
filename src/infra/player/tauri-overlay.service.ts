import { invoke } from "@tauri-apps/api/core";

import { emitTo, listen } from "@tauri-apps/api/event";

const MAIN_WINDOW = "main";

const RELOAD_EVENT = "player:overlay-reload";

class TauriOverlayService {
  private queue: Promise<void> = Promise.resolve();

  synchronize(enabled: boolean): Promise<void> {
    const operation = this.queue.then(() =>
      invoke<void>("player_overlay_sync", {
        enabled,
      }),
    );

    this.queue = operation.catch(() => undefined);

    return operation;
  }

  reload(): Promise<void> {
    return emitTo(MAIN_WINDOW, RELOAD_EVENT);
  }

  onReload(callback: () => void): Promise<() => void> {
    return listen(RELOAD_EVENT, () => {
      callback();
    });
  }
}

export const overlayService = new TauriOverlayService();

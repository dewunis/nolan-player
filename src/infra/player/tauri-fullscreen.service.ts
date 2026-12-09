import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

const FULLSCREEN_EVENT = "player:fullscreen";

class TauriFullscreenService {
  private async execute<T>(
    command: string,
    args?: Record<string, unknown>,
  ): Promise<T> {
    try {
      return await invoke<T>(command, args);
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  setFullscreen(fullscreen: boolean): Promise<void> {
    return this.execute<void>("player_set_fullscreen", { fullscreen });
  }

  isFullscreen(): Promise<boolean> {
    return this.execute<boolean>("player_is_fullscreen");
  }

  subscribe(listener: (fullscreen: boolean) => void): Promise<() => void> {
    return listen<boolean>(FULLSCREEN_EVENT, (event) =>
      listener(event.payload),
    );
  }
}

export const fullscreenService = new TauriFullscreenService();

import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

const PIP_MODE_EVENT = "player:pip-mode";

class TauriPipService {
  private async execute<T>(command: string): Promise<T> {
    try {
      return await invoke<T>(command);
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  open(): Promise<void> {
    return this.execute<void>("player_pip_open");
  }

  startDragging(): Promise<void> {
    return this.execute<void>("player_pip_drag");
  }

  restore(): Promise<void> {
    return this.execute<void>("player_pip_restore");
  }

  release(): Promise<void> {
    return this.execute<void>("player_pip_release");
  }

  isActive(): Promise<boolean> {
    return this.execute<boolean>("player_pip_is_active");
  }

  subscribe(listener: (active: boolean) => void): Promise<() => void> {
    return listen<boolean>(PIP_MODE_EVENT, (event) => {
      listener(event.payload);
    });
  }
}

export const pipService = new TauriPipService();

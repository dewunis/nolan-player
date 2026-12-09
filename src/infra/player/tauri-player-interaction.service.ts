import { listen } from "@tauri-apps/api/event";

export type PlayerInteraction =
  | "toggleFullscreen"
  | "exitFullscreen"
  | "togglePip"
  | "seekBackward"
  | "seekForward";

const INTERACTION_EVENT = "player:interaction";

class TauriPlayerInteractionService {
  subscribe(
    listener: (action: PlayerInteraction) => void,
  ): Promise<() => void> {
    return listen<PlayerInteraction>(INTERACTION_EVENT, (event) => {
      listener(event.payload);
    });
  }
}

export const playerInteractionService = new TauriPlayerInteractionService();

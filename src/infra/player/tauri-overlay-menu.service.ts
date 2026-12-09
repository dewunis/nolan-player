import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

const MENU_CLOSED_EVENT = "player:overlay-menu-closed";

let queue: Promise<void> = Promise.resolve();

function setOpen(open: boolean): Promise<void> {
  const operation = queue.then(async () => {
    try {
      await invoke<void>("player_overlay_set_menu_open", {
        open,
      });
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error(
            typeof error === "string"
              ? error
              : "Impossible de modifier le menu du lecteur.",
          );
    }
  });

  queue = operation.catch(() => {});

  return operation;
}

async function onClosed(listener: () => void): Promise<() => void> {
  return listen<void>(MENU_CLOSED_EVENT, () => {
    listener();
  });
}

export const overlayMenuService = {
  setOpen,
  onClosed,
};

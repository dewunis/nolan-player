import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
import { LogicalSize } from "@tauri-apps/api/dpi";
import { isTauri } from "@tauri-apps/api/core";

const DEFAULT_WIDTH = 1280;
const DEFAULT_HEIGHT = 680;

export async function initializeWindow() {
  if (!isTauri()) return;

  const appWindow = getCurrentWindow();

  try {
    const monitor = await currentMonitor();

    if (!monitor) return;

    const scale = monitor.scaleFactor;

    const availableWidth = monitor.workArea.size.width / scale;

    const availableHeight = monitor.workArea.size.height / scale;

    const outerSize = await appWindow.outerSize();
    const innerSize = await appWindow.innerSize();

    const borderWidth = (outerSize.width - innerSize.width) / scale;

    const borderHeight = (outerSize.height - innerSize.height) / scale;

    const width = Math.floor(
      Math.min(DEFAULT_WIDTH, availableWidth - borderWidth - 16),
    );

    const height = Math.floor(
      Math.min(DEFAULT_HEIGHT, availableHeight - borderHeight - 16),
    );

    const size = new LogicalSize(width, height);

    await appWindow.setMinSize(size);
    await appWindow.setSize(size);
    await appWindow.center();
  } finally {
    await appWindow.show();
  }
}

import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";

import { LogicalSize } from "@tauri-apps/api/dpi";
import { isTauri } from "@tauri-apps/api/core";

const DEFAULT_WIDTH = 1280;
const DEFAULT_HEIGHT = 700;
const MIN_WIDTH = 1120;
const MIN_HEIGHT = 640;

const SCREEN_MARGIN = 16;

export async function initializeWindow() {
  if (!isTauri()) return;

  const appWindow = getCurrentWindow();

  if (appWindow.label !== "main") return;

  try {
    const monitor = await currentMonitor();

    let width = DEFAULT_WIDTH;
    let height = DEFAULT_HEIGHT;

    if (monitor) {
      const scale = monitor.scaleFactor;

      const [outerSize, innerSize] = await Promise.all([
        appWindow.outerSize(),
        appWindow.innerSize(),
      ]);

      const availableWidth = monitor.workArea.size.width / scale;

      const availableHeight = monitor.workArea.size.height / scale;

      const borderWidth = (outerSize.width - innerSize.width) / scale;

      const borderHeight = (outerSize.height - innerSize.height) / scale;

      width = Math.max(
        1,
        Math.floor(
          Math.min(DEFAULT_WIDTH, availableWidth - borderWidth - SCREEN_MARGIN),
        ),
      );

      height = Math.max(
        1,
        Math.floor(
          Math.min(
            DEFAULT_HEIGHT,
            availableHeight - borderHeight - SCREEN_MARGIN,
          ),
        ),
      );
    }

    const size = new LogicalSize(width, height);

    await appWindow.setMinSize(
      new LogicalSize(Math.min(MIN_WIDTH, width), Math.min(MIN_HEIGHT, height)),
    );
    await appWindow.setSize(size);
    await appWindow.center();

    console.info("[Window] Minimum size:", {
      width: Math.min(MIN_WIDTH, width),
      height: Math.min(MIN_HEIGHT, height),
    });
  } catch (error) {
    console.error("[Window] Initialization failed:", error);
  } finally {
    await appWindow.show();
  }
}

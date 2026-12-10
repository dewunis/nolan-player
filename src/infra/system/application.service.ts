import { invoke } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";

const applicationService = {
  async exit(): Promise<void> {
    await invoke<void>("exit_application");
  },

  async version(): Promise<string> {
    return getVersion();
  },
};

export { applicationService };

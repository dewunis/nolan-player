import { invoke } from "@tauri-apps/api/core";

const applicationService = {
  async exit(): Promise<void> {
    await invoke<void>("exit_application");
  },
};

export { applicationService };

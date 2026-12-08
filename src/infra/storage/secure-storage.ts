import { invoke } from "@tauri-apps/api/core";

const secureStorage = {
  async set(key: string, password: string): Promise<void> {
    await invoke("save_credential", {
      key,
      password,
    });
  },

  async get(key: string): Promise<string | null> {
    return invoke<string | null>("get_credential", {
      key,
    });
  },

  async remove(key: string): Promise<void> {
    await invoke("delete_credential", {
      key,
    });
  },
};

export { secureStorage };

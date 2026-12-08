import { secureStorage } from "@/infra/storage/secure-storage";

const getKey = (id: string) => `playlist:${id}`;

const playlistCredentialsService = {
  async save(id: string, password: string): Promise<void> {
    await secureStorage.set(getKey(id), password);
  },

  async get(id: string): Promise<string | null> {
    return secureStorage.get(getKey(id));
  },

  async remove(id: string): Promise<void> {
    await secureStorage.remove(getKey(id));
  },
};

export { playlistCredentialsService };

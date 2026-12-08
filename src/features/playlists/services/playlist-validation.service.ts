import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";

import type { CreatePlaylistInput } from "../types/playlist";

const playlistValidationService = {
  async validate(input: CreatePlaylistInput) {
    return iptvRepository.validateCredentials({
      serverUrl: input.serverUrl,
      username: input.username,
      password: input.password,
    });
  },
};

export { playlistValidationService };

import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import type {
  PlayerRepository,
  PlaybackSnapshotListener,
  Unsubscribe,
} from "@/core/player/repository";

import type { PlaybackRequest, PlaybackSnapshot } from "@/core/player/types";

const PLAYER_SNAPSHOT_EVENT = "player:snapshot";

class TauriPlayerRepository implements PlayerRepository {
  private async execute<T>(
    command: string,
    args?: Record<string, unknown>,
  ): Promise<T> {
    try {
      return await invoke<T>(command, args);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }

      throw new Error(
        typeof error === "string"
          ? error
          : "Une erreur du lecteur est survenue.",
      );
    }
  }

  load(request: PlaybackRequest): Promise<void> {
    return this.execute<void>("player_load", {
      request,
    });
  }

  play(): Promise<void> {
    return this.execute<void>("player_play");
  }

  pause(): Promise<void> {
    return this.execute<void>("player_pause");
  }

  stop(): Promise<void> {
    return this.execute<void>("player_stop");
  }

  setVolume(volume: number): Promise<void> {
    if (!Number.isFinite(volume)) {
      return Promise.reject(new Error("Volume invalide."));
    }

    const normalizedVolume = Math.round(Math.min(100, Math.max(0, volume)));

    return this.execute<void>("player_set_volume", {
      volume: normalizedVolume,
    });
  }

  setMute(muted: boolean): Promise<void> {
    return this.execute<void>("player_set_mute", {
      muted,
    });
  }

  selectAudioTrack(trackId: number): Promise<void> {
    if (!Number.isSafeInteger(trackId) || trackId <= 0) {
      return Promise.reject(new Error("Identifiant de piste audio invalide."));
    }

    return this.execute<void>("player_select_audio_track", {
      trackId,
    });
  }

  selectSubtitleTrack(trackId: number | null): Promise<void> {
    if (trackId !== null && (!Number.isSafeInteger(trackId) || trackId <= 0)) {
      return Promise.reject(new Error("Identifiant de sous-titre invalide."));
    }

    return this.execute<void>("player_select_subtitle_track", {
      trackId,
    });
  }

  seekAbsolute(position: number): Promise<void> {
    if (!Number.isFinite(position) || position < 0) {
      return Promise.reject(new Error("Position de lecture invalide."));
    }

    return this.execute<void>("player_seek_absolute", {
      position,
    });
  }

  seekRelative(offset: number): Promise<void> {
    if (!Number.isFinite(offset)) {
      return Promise.reject(new Error("Déplacement temporel invalide."));
    }

    return this.execute<void>("player_seek_relative", {
      offset,
    });
  }

  setSpeed(speed: number): Promise<void> {
    if (!Number.isFinite(speed) || speed <= 0) {
      return Promise.reject(new Error("Vitesse de lecture invalide."));
    }

    return this.execute<void>("player_set_speed", {
      speed,
    });
  }

  getSnapshot(): Promise<PlaybackSnapshot> {
    return this.execute<PlaybackSnapshot>("player_get_snapshot");
  }

  async subscribe(listener: PlaybackSnapshotListener): Promise<Unsubscribe> {
    return listen<PlaybackSnapshot>(PLAYER_SNAPSHOT_EVENT, (event) => {
      listener(event.payload);
    });
  }

  shutdown(): Promise<void> {
    return this.execute<void>("player_shutdown");
  }
}

export const playerRepository: PlayerRepository = new TauriPlayerRepository();

import { useEffect, useState } from "react";
import { iptvRepository } from "@/infra/iptv/tauri-iptv.repository";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { SyncProgress } from "@/core/iptv/types";

const SYNC_PROGRESS_EVENT = "iptv:sync-progress";

function useSyncProgress(playlistId: string | null | undefined) {
  const [progress, setProgress] = useState<SyncProgress | null>(null);

  useEffect(() => {
    setProgress(null);

    if (!playlistId) {
      return;
    }

    let disposed = false;
    let eventReceived = false;
    let unlisten: UnlistenFn | undefined;

    async function initialize() {
      try {
        const stop = await listen<SyncProgress>(
          SYNC_PROGRESS_EVENT,
          ({ payload }) => {
            if (disposed || payload.playlistId !== playlistId) {
              return;
            }

            eventReceived = true;

            setProgress(payload);
          },
        );

        if (disposed) {
          stop();
          return;
        }

        unlisten = stop;
      } catch (error) {
        console.error("[Sync] Event subscription failed:", error);
      }

      try {
        const current = await iptvRepository.getSyncStatus(playlistId!);

        if (!disposed && !eventReceived) {
          setProgress(current);
        }
      } catch (error) {
        console.error("[Sync] Status loading failed:", error);
      }
    }

    void initialize();

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [playlistId]);

  const current = progress?.playlistId === playlistId ? progress : null;

  const isSyncing =
    current?.stage === "authenticating" ||
    current?.stage === "downloading" ||
    current?.stage === "persisting";

  return {
    progress: current,
    isSyncing,
  };
}

export { useSyncProgress };

import { useEffect, useRef, useState } from "react";

type LiveRecoveryOptions = {
  mediaKey: string;
  enabled: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  hasError: boolean;
  retry: () => void;
};

// Leave brief stalls to the engine. Limit reloads when a provider stays unavailable.
export function useLiveRecovery({ mediaKey, enabled, isPlaying, isBuffering, hasError, retry }: LiveRecoveryOptions) {
  const attempts = useRef(0);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => { attempts.current = 0; }, [mediaKey]);

  useEffect(() => {
    const update = () => {
      if (navigator.onLine) attempts.current = 0;
      setOnline(navigator.onLine);
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !online) return;
    if (isPlaying) {
      const timer = window.setTimeout(() => { attempts.current = 0; }, 30_000);
      return () => window.clearTimeout(timer);
    }
    if ((!hasError && !isBuffering) || attempts.current >= 3) return;
    const delay = isBuffering ? 20_000 : 2_000 * 2 ** attempts.current;
    const timer = window.setTimeout(() => {
      attempts.current += 1;
      retry();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [mediaKey, enabled, online, isPlaying, isBuffering, hasError, retry]);
}

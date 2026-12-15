import { useEffect } from "react";
import { overlayService } from "@/infra/player/tauri-overlay.service";
import { usePictureInPicture } from "@/features/player/hooks/usePictureInPicture";

export function PictureInPictureScreen() {
  const { isActive } = usePictureInPicture();
  useEffect(() => {
    if (!isActive) return;
    let disposed = false;
    let pending = false;
    async function synchronize() {
      if (disposed || pending) return;
      pending = true;
      try {
        await overlayService.synchronize(true);
      } catch (error) {
        if (!disposed) console.error("[PiP overlay]", error);
      } finally {
        pending = false;
      }
    }
    void synchronize();
    const timer = window.setInterval(synchronize, 100);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [isActive]);
  // The native surface fills this window; controls use the existing native overlay.
  return <main className="h-dvh w-full overflow-hidden bg-black" />;
}

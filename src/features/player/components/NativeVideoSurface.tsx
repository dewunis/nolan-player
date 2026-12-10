import { useEffect } from "react";

import {
    LoaderCircle,
    MonitorPlay,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { useNativeVideoSurface } from "../hooks/useNativeVideoSurface";

interface NativeVideoSurfaceProps {
    enabled?: boolean;
    className?: string;
    onReadyChange?: (ready: boolean) => void;
}

export function NativeVideoSurface({
    enabled = true,
    className,
    onReadyChange,
}: NativeVideoSurfaceProps) {
    const {
        containerRef,
        isReady,
        error,
    } = useNativeVideoSurface(enabled);

    useEffect(() => {
        onReadyChange?.(isReady && enabled);
    }, [isReady, enabled, onReadyChange]);

    return (
        <div
            ref={containerRef}
            className={cn(
                "relative flex aspect-video w-full",
                "items-center justify-center",
                "overflow-hidden rounded-xl bg-black text-white",
                className
            )}
        >
            {!isReady && (
                <div className="flex flex-col items-center gap-3 p-4">
                    {error ? (
                        <MonitorPlay className="size-10 text-white/40" />
                    ) : (
                        <LoaderCircle className="size-8 animate-spin text-white/60" />
                    )}

                    <span className="text-sm font-medium text-white/60">
                        {error
                            ? "Surface vidéo indisponible"
                            : "Initialisation du lecteur..."}
                    </span>

                    {error && (
                        <span className="text-center text-xs text-red-400">
                            {error}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

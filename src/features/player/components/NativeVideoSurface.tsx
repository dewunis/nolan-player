import { MonitorPlay } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNativeVideoSurface, } from "../hooks/useNativeVideoSurface";

interface NativeVideoSurfaceProps {
    enabled?: boolean;
    className?: string;
}

export function NativeVideoSurface({
    enabled = true,
    className,
}: NativeVideoSurfaceProps) {
    const {
        containerRef,
        error,
    } = useNativeVideoSurface(enabled);
    return (
        <div
            ref={containerRef}
            className={cn(
                "relative flex aspect-video w-full",
                "items-center justify-center",
                "overflow-hidden bg-black text-white",
                className
            )}
        >
            <div className="flex flex-col items-center gap-3 p-4">
                <MonitorPlay
                    className="size-10 text-white/40"
                />

                <span className="text-sm font-medium text-white/60">
                    {error
                        ? "Surface vidéo indisponible"
                        : "Lecteur vidéo"}
                </span>

                {error && (
                    <span className="text-center text-xs text-red-400">
                        {error}
                    </span>
                )}
            </div>
        </div>
    );
}
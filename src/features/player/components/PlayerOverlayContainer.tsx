import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { usePlayer } from "../hooks/usePlayer";

interface PlayerOverlayContainerProps {
    children: ReactNode;
    className?: string;
}

export function PlayerOverlayContainer({
    children,
    className,
}: PlayerOverlayContainerProps) {
    const player = usePlayer();

    const hasTimeline =
        player.isOnDemand &&
        player.duration !== null &&
        Number.isFinite(player.duration) &&
        player.duration > 0;

    return (
        <div className="flex h-full w-full flex-col justify-end bg-transparent">
            <div
                className={cn(
                    "flex w-full min-w-0 max-h-full shrink-0 flex-col justify-center",
                    "rounded-xl bg-black/75 px-2 text-white",
                    hasTimeline
                        ? "h-[96px] py-2"
                        : "h-[58px]",
                    className,
                )}
            >
                {children}
            </div>
        </div>
    );
}

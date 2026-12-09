import { useState } from "react";

import { Film } from "lucide-react";

import { cn } from "@/lib/utils";

interface VodDetailsPosterProps {
    src: string | null;
    title: string;
    className?: string;
}

function PosterImage({
    src,
    title,
}: Pick<VodDetailsPosterProps, "src" | "title">) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-muted p-5 text-muted-foreground">
                <Film className="size-14 opacity-40" />

                <span className="line-clamp-3 text-center text-sm">
                    {title}
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={title}
            draggable={false}
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
        />
    );
}

export function VodDetailsPoster({
    src,
    title,
    className,
}: VodDetailsPosterProps) {
    return (
        <div
            className={cn(
                "aspect-[2/3] w-full overflow-hidden",
                "rounded-xl border bg-card shadow-lg",
                className,
            )}
        >
            <PosterImage
                key={src ?? "fallback"}
                src={src}
                title={title}
            />
        </div>
    );
}
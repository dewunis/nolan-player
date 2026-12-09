import { useState } from "react";

interface VodDetailsBackdropProps {
    src: string | null;
}

function BackdropImage({
    src,
}: {
    src: string;
}) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return null;
    }

    return (
        <img
            src={src}
            alt=""
            aria-hidden="true"
            draggable={false}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-25 dark:opacity-35"
        />
    );
}

export function VodDetailsBackdrop({
    src,
}: VodDetailsBackdropProps) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[540px] overflow-hidden"
        >
            {src && (
                <BackdropImage
                    key={src}
                    src={src}
                />
            )}

            <div className="absolute inset-0 bg-linear-to-r from-background via-background/70 to-background/20" />

            <div className="absolute inset-0 bg-linear-to-t from-background via-background/20 to-transparent" />
        </div>
    );
}
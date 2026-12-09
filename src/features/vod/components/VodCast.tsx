interface VodCastProps {
    actors: string[];
}

function getInitials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
}

export function VodCast({
    actors,
}: VodCastProps) {
    const cast = [
        ...new Set(
            actors
                .map((actor) => actor.trim())
                .filter(Boolean),
        ),
    ];

    if (cast.length === 0) {
        return null;
    }

    return (
        <section className="min-w-0 space-y-4">
            <h2 className="text-lg font-semibold">
                Distribution
            </h2>

            <div className="flex gap-5 overflow-x-auto pb-4">
                {cast.map((actor) => (
                    <div
                        key={actor}
                        className="flex w-28 shrink-0 flex-col items-center gap-3"
                    >
                        <div className="flex size-20 items-center justify-center rounded-full border bg-muted text-lg font-medium text-muted-foreground">
                            {getInitials(actor)}
                        </div>

                        <span
                            title={actor}
                            className="line-clamp-2 text-center text-sm font-medium"
                        >
                            {actor}
                        </span>
                    </div>
                ))}
            </div>
        </section>
    );
}
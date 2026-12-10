import { useEffect, useState } from "react";
import { usePreferencesStore } from "@/features/settings";

function Clock() {
    const [now, setNow] = useState(() => new Date());
    const timeFormat = usePreferencesStore((state) => state.timeFormat);

    useEffect(() => {
        const interval = setInterval(() => {
            setNow(new Date());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const time = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: timeFormat === "12h",
    }).format(now);

    const date = new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "short",
    }).format(now);

    return (
        <div className="flex flex-col">
            <span className="text-lg font-semibold tabular-nums">
                {time}
            </span>

            <span className="text-sm text-muted-foreground capitalize">
                {date}
            </span>
        </div>
    );
}

export { Clock };

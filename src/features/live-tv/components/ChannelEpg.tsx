import { useEffect, useMemo, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { usePreferencesStore } from "@/features/settings";
import { useChannelEpg } from "../hooks/useChannelEpg";
import type { CatalogItem } from "@/core/iptv/catalog.types";

function ChannelEpg({ channel }: { channel: CatalogItem }) {
  const { programs, isLoading } = useChannelEpg(channel);
  const timeFormat = usePreferencesStore((state) => state.timeFormat);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Math.floor(Date.now() / 1000)),
      30_000,
    );
    return () => window.clearInterval(timer);
  }, []);

  const current = useMemo(
    () =>
      programs.find(
        (program) =>
          program.startTimestamp <= now && program.endTimestamp > now,
      ),
    [now, programs],
  );
  const next = useMemo(
    () => programs.find((program) => program.startTimestamp > now),
    [now, programs],
  );

  if (isLoading || (!current && !next)) return null;

  const formatTime = (timestamp: number) =>
    new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: timeFormat === "12h",
    }).format(new Date(timestamp * 1000));
  const progress = current
    ? Math.min(
        100,
        Math.max(
          0,
          ((now - current.startTimestamp) /
            (current.endTimestamp - current.startTimestamp)) *
            100,
        ),
      )
    : 0;

  return (
    <section
      className="space-y-3 rounded-xl border bg-card p-4"
      aria-label="Programme TV"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        Programme TV
      </div>
      {current && (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{current.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatTime(current.startTimestamp)} -{" "}
                {formatTime(current.endTimestamp)}
              </p>
            </div>
            <span className="shrink-0 text-xs text-primary">En cours</span>
          </div>
          <Progress value={progress} className="h-1" />
          {current.description && (
            <p className="text-xs text-muted-foreground">
              {current.description}
            </p>
          )}
        </div>
      )}
      {next && (
        <div className="border-t pt-3">
          <p className="text-xs text-muted-foreground">
            Suivant · {formatTime(next.startTimestamp)}
          </p>
          <p className="break-words text-sm">{next.title}</p>
        </div>
      )}
    </section>
  );
}

export { ChannelEpg };

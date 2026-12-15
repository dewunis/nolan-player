import { AppTooltip } from "@/components/common/AppTooltip";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { CastMember } from "@/core/iptv/cast.types";

interface VodCastProps {
  actors: CastMember[];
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

export function VodCast({ actors }: VodCastProps) {
  const cast = actors;

  if (cast.length === 0) {
    return null;
  }

  return (
    <section className="min-w-0 space-y-4">
      <h2 className="text-lg font-semibold">Distribution</h2>

      <div className="flex gap-5 overflow-x-auto pb-4">
        {cast.map((actor) => (
          <div
            key={actor.name}
            className="flex w-28 shrink-0 flex-col items-center gap-3"
          >
            <Avatar className="size-20 border">
              {actor.image && (
                <AvatarImage
                  src={actor.image}
                  alt={actor.name}
                  loading="lazy"
                  decoding="async"
                  className="object-cover"
                />
              )}
              <AvatarFallback className="text-lg font-medium text-muted-foreground">
                {getInitials(actor.name)}
              </AvatarFallback>
            </Avatar>

            <AppTooltip content={actor.name}>
              <span className="line-clamp-2 text-center text-sm font-medium">
                {actor.name}
              </span>
            </AppTooltip>
          </div>
        ))}
      </div>
    </section>
  );
}

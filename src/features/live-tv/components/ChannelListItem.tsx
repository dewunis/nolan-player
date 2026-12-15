import { AppTooltip } from "@/components/common/AppTooltip";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/common/Icon";

import type { CatalogItem } from "@/core/iptv/catalog.types";

import { cn } from "@/lib/utils";
import { FavoriteButton } from "@/features/favorites";
import { HistoryRemoveButton } from "@/features/history";

import { ChannelLogo } from "./ChannelLogo";

type ChannelListItemProps = {
  channel: CatalogItem;
  selected: boolean;
  onSelect: (channel: CatalogItem) => void;
  showHistoryAction?: boolean;
};

function ChannelListItem({
  channel,
  selected,
  onSelect,
  showHistoryAction = false,
}: ChannelListItemProps) {
  return (
    <div className="relative">
      <AppTooltip content={channel.name}>
        <Button
          variant="ghost"
          aria-pressed={selected}
          onClick={() => onSelect(channel)}

          className={cn(
            "h-auto min-h-16 w-full",
            "justify-start gap-3 rounded-lg p-2",
            "text-left",
            selected && "bg-accent text-accent-foreground",
          )}
        >
          <ChannelLogo name={channel.name} image={channel.image} />

          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-medium">{channel.name}</p>

            <p className="text-xs text-muted-foreground">Chaîne TV</p>
          </div>

          {selected && (
            <Icon
              icon={ChevronRight}
              className="size-4 shrink-0 text-primary"
            />
          )}
        </Button>
      </AppTooltip>
      {!showHistoryAction && (
        <FavoriteButton
          mediaType="live"
          mediaId={channel.id}
          className="absolute top-1/2 right-1 -translate-y-1/2 bg-background/80"
        />
      )}
      {showHistoryAction && (
        <HistoryRemoveButton
          mediaType="live"
          mediaId={channel.id}
          className="absolute top-1/2 right-1 -translate-y-1/2 bg-background/80"
        />
      )}
    </div>
  );
}

export { ChannelListItem };

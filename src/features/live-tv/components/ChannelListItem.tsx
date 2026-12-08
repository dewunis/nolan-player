import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/common/Icon";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import { cn } from "@/lib/utils";

import { ChannelLogo } from "./ChannelLogo";

type ChannelListItemProps = {
    channel: CatalogItem;
    selected: boolean;
    onSelect: (channel: CatalogItem) => void;
};

function ChannelListItem({
    channel,
    selected,
    onSelect,
}: ChannelListItemProps) {
    return (
        <Button
            variant="ghost"
            aria-pressed={selected}
            onClick={() => onSelect(channel)}
            title={channel.name}
            className={cn(
                "h-auto min-h-16 w-full",
                "justify-start gap-3 rounded-lg p-2",
                "text-left",
                selected &&
                "bg-accent text-accent-foreground"
            )}
        >
            <ChannelLogo
                name={channel.name}
                image={channel.image}
            />

            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-medium">
                    {channel.name}
                </p>

                <p className="text-xs text-muted-foreground">
                    Chaîne TV
                </p>
            </div>

            {selected && (
                <Icon
                    icon={ChevronRight}
                    className="size-4 shrink-0 text-primary"
                />
            )}
        </Button>
    );
}

export { ChannelListItem };
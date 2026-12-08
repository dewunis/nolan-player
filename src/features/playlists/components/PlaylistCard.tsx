import { ListVideo } from "lucide-react";

import { Icon } from "@/components/common/Icon";
import { MarqueeText } from "@/components/common/MarqueeText";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { Playlist } from "../types/playlist";
import { PlaylistCardActions } from "./PlaylistCardActions";

type PlaylistCardProps = {
    playlist: Playlist;
    isActive: boolean;
    onSelect: () => void;
    onDelete: () => void;
};

function PlaylistCard({
    playlist,
    isActive,
    onSelect,
    onDelete,
}: PlaylistCardProps) {
    return (
        <Card
            className={cn(
                "flex h-44 w-full min-w-0 flex-col gap-0 p-5",
                isActive && "border-primary ring-1 ring-primary"
            )}
        >
            <div className="flex items-center justify-between">
                <Icon
                    icon={ListVideo}
                    className="size-7 text-primary"
                />

                <PlaylistCardActions
                    isActive={isActive}
                    onSelect={onSelect}
                    onDelete={onDelete}
                />
            </div>

            <button
                type="button"
                onClick={onSelect}
                aria-pressed={isActive}
                className="
                    flex min-w-0 flex-1 flex-col
                    justify-between rounded-md text-left
                    focus-visible:ring-2
                    focus-visible:ring-ring
                "
            >
                <div className="w-full min-w-0">
                    <MarqueeText
                        text={playlist.name}
                        className="text-xl font-semibold"
                    />

                    <p className="text-sm text-muted-foreground">
                        Xtream Codes API
                    </p>
                </div>

                <Badge
                    variant={isActive ? "default" : "secondary"}
                >
                    {isActive ? "Sélectionnée" : "Enregistrée"}
                </Badge>
            </button>
        </Card>
    );
}

export { PlaylistCard };
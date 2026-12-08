import {
    EllipsisVertical,
    Check,
    Trash2,
} from "lucide-react";

import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type PlaylistCardActionsProps = {
    isActive: boolean;
    onSelect: () => void;
    onDelete: () => void;
};

function PlaylistCardActions({
    isActive,
    onSelect,
    onDelete,
}: PlaylistCardActionsProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Actions de la playlist"
                    />
                }
            >
                <Icon
                    icon={EllipsisVertical}
                    className="size-5"
                />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
                <DropdownMenuItem
                    disabled={isActive}
                    onClick={onSelect}
                >
                    <Icon icon={Check} className="size-4" />
                    Sélectionner
                </DropdownMenuItem>

                <DropdownMenuItem
                    variant="destructive"
                    onClick={onDelete}
                >
                    <Icon icon={Trash2} className="size-4" />
                    Supprimer
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export { PlaylistCardActions };
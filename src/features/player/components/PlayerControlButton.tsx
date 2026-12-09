import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { Icon } from "@/components/common/Icon";

interface PlayerControlButtonProps {
    icon: LucideIcon;
    label: string;
    disabled?: boolean;
    onClick: () => void;
}

export function PlayerControlButton({
    icon,
    label,
    disabled = false,
    onClick,
}: PlayerControlButtonProps) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-10 shrink-0"
                        disabled={disabled}
                        aria-label={label}
                        onClick={onClick}
                    />
                }
            >
                <Icon
                    icon={icon}
                    className="size-5"
                />
            </TooltipTrigger>

            <TooltipContent side="bottom">
                {label}
            </TooltipContent>
        </Tooltip>
    );
}
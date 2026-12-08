import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "cn";
import { LogOut, RefreshCcw } from "lucide-react";

type HomeHeaderActionsProps = {
    onRefresh: () => void;
    isRefreshing?: boolean;
    canRefresh?: boolean;
};

function HomeHeaderActions({
    onRefresh,
    isRefreshing = false,
    canRefresh = true,
}: HomeHeaderActionsProps) {
    return (
        <div className="flex items-center gap-x-2">
            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label="Actualiser"
                            disabled={!canRefresh || isRefreshing}
                            onClick={onRefresh}
                            className="
                                text-muted-foreground
                                hover:bg-accent
                                hover:text-primary
                            "
                        />
                    }
                >
                    <Icon
                        icon={RefreshCcw}
                        className={cn(
                            "size-5",
                            isRefreshing && "animate-spin"
                        )}
                    />
                </TooltipTrigger>

                <TooltipContent side="bottom">
                    Actualiser
                </TooltipContent>
            </Tooltip>

            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label="Déconnexion"
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        />
                    }
                >
                    <Icon
                        icon={LogOut}
                        className="size-5"
                    />
                </TooltipTrigger>

                <TooltipContent side="bottom">
                    Déconnexion
                </TooltipContent>
            </Tooltip>
        </div>
    );
}

export { HomeHeaderActions };
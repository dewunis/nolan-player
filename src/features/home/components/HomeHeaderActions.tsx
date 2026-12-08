import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { LogOut, RefreshCcw } from "lucide-react";

function HomeHeaderActions() {
    return (
        <div className="flex items-center gap-x-2">
            <Tooltip>
                <TooltipTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label="Actualiser"
                            className="text-muted-foreground hover:bg-accent hover:text-primary"
                        />
                    }
                >
                    <Icon
                        icon={RefreshCcw}
                        className="size-5"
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
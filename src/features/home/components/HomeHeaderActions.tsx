import { LogOut, RefreshCcw } from "lucide-react";
import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";

function HomeHeaderActions() {
    return (
        <div className="flex items-center gap-x-2">
            <Button
                variant="ghost"
                aria-label="Refresh"
                size="icon-lg"
            >
                <Icon className="size-5" icon={RefreshCcw} />
            </Button>

            <Button
                variant="ghost"
                aria-label="Logout"
                size="icon-lg"
            >
                <Icon className="size-5" icon={LogOut} />
            </Button>
        </div>
    );
}

export { HomeHeaderActions }
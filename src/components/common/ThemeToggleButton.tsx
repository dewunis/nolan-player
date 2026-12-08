import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { Icon } from "@/components/common/Icon";
import { useTheme } from "@/app/providers/ThemeProvider";

function ThemeToggleButton() {
    const { theme, toggleTheme } = useTheme();

    const isDark = theme === "dark";

    const label = isDark
        ? "Activer le thème clair"
        : "Activer le thème sombre";

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant="outline"
                        onClick={toggleTheme}
                        aria-label={label}
                        className={'rounded-full'}
                        size="icon-lg"
                    >
                        <Icon icon={isDark ? Sun : Moon} />
                    </Button>
                }
            />

            <TooltipContent>
                {label}
            </TooltipContent>
        </Tooltip>
    );
}

export { ThemeToggleButton };
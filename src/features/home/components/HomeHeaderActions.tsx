import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RefreshCw } from "lucide-react";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { ExitAppButton } from "@/components/common/ExitAppButton";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon-lg"
              className={"rounded-full"}
              onClick={onRefresh}
              disabled={!canRefresh || isRefreshing}
              aria-label={t("settings:refreshCatalog")}
            >
              <Icon
                icon={RefreshCw}
                className={isRefreshing ? "animate-spin" : undefined}
              />
            </Button>
          }
        />

        <TooltipContent>{t("settings:refreshCatalog")}</TooltipContent>
      </Tooltip>

      <ThemeToggleButton />

      <ExitAppButton disabled={isRefreshing} />
    </div>
  );
}

export { HomeHeaderActions };

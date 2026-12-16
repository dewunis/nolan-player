import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Icon } from "@/components/common/Icon";

import { applicationService } from "@/infra/system/application.service";
import { useTranslation } from "react-i18next";

type ExitAppButtonProps = {
  disabled?: boolean;
};

function ExitAppButton({ disabled = false }: ExitAppButtonProps) {
  const { t } = useTranslation();
  const label = t("common:close");
  async function handleExit() {
    try {
      await applicationService.exit();
    } catch (error) {
      console.error("[Application] Exit failed:", error);
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            onClick={handleExit}
            disabled={disabled}
            aria-label={label}
            className={"rounded-full"}
            size="icon-lg"
          >
            <Icon icon={LogOut} />
          </Button>
        }
      />

      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export { ExitAppButton };

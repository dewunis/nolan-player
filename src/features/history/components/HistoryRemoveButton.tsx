import { AppTooltip } from "@/components/common/AppTooltip";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { MediaType } from "@/core/iptv/catalog.types";

import { useHistoryMutation } from "../hooks/useHistoryMutation";
import { useTranslation } from "react-i18next";

interface HistoryRemoveButtonProps {
  mediaType: MediaType;
  mediaId: number;
  className?: string;
}

export function HistoryRemoveButton({
  mediaType,
  mediaId,
  className,
}: HistoryRemoveButtonProps) {
  const history = useHistoryMutation();
  const { t } = useTranslation();

  return (
    <AppTooltip content={t("extra:tooltips.removeHistory")}>
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className={className}
        disabled={history.isPending}
        aria-label={t("extra:tooltips.removeHistory")}

        onClick={(event) => {
          event.stopPropagation();
          history.remove(mediaType, mediaId);
        }}
      >
        <X className="size-4" />
      </Button>
    </AppTooltip>
  );
}

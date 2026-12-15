import { AppTooltip } from "@/components/common/AppTooltip";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { MediaType } from "@/core/iptv/catalog.types";

import { useHistoryMutation } from "../hooks/useHistoryMutation";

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

  return (
    <AppTooltip content="Retirer de l’historique">
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className={className}
        disabled={history.isPending}
        aria-label="Retirer de l’historique"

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

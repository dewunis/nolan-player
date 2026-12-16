import { EllipsisVertical, Check, Trash2 } from "lucide-react";

import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("ui:playlists.manage")}
          />
        }
      >
        <Icon icon={EllipsisVertical} className="size-5" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={isActive} onClick={onSelect}>
          <Icon icon={Check} className="size-4" />
          {t("extra:playlist.select")}
        </DropdownMenuItem>

        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Icon icon={Trash2} className="size-4" />
          {t("ui:playlists.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { PlaylistCardActions };

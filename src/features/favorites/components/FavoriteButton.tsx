import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavoriteState } from "../hooks/useFavoriteState";
import type { MediaType } from "@/core/iptv/catalog.types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";

export function FavoriteButton({
  mediaType,
  mediaId,
  className = "",
}: {
  mediaType: MediaType;
  mediaId: number;
  className?: string;
}) {
  const favorites = useFavoriteState(mediaType);
  const favorite = favorites.isFavorite(mediaId);
  const { t } = useTranslation();
  const label = favorite
    ? t("extra:tooltips.removeFavorite")
    : t("extra:tooltips.addFavorite");
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className={className}
            disabled={favorites.isPending}
            aria-label={label}
            onClick={(event) => {
              event.stopPropagation();
              favorites.toggle(mediaId);
            }}
          >
            <Heart
              className={
                favorite ? "size-4 fill-primary text-primary" : "size-4"
              }
            />
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

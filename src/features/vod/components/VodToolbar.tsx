import { AppTooltip } from "@/components/common/AppTooltip";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface VodToolbarProps {
  title: string;
  loadedCount: number;
  total: number;
  itemLabel: string;
  loading?: boolean;
  actions?: ReactNode;
}

export function VodToolbar({
  title,
  loadedCount,
  total,
  itemLabel,
  loading = false,
  actions,
}: VodToolbarProps) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-4">
      <div className="min-w-0">
        <AppTooltip content={title}>
          <h1 className="truncate text-lg font-semibold tracking-tight">
            {title}
          </h1>
        </AppTooltip>

        <p className="mt-1 text-sm text-muted-foreground">
          {loading
            ? t("common:loading")
            : `${loadedCount.toLocaleString(i18n.language === "en" ? "en-US" : "fr-FR")} / ${total.toLocaleString(i18n.language === "en" ? "en-US" : "fr-FR")} ${itemLabel}`}
        </p>
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

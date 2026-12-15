import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Pause,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface VodPlaybackStatusProps {
  isLoading?: boolean;
  isBuffering?: boolean;
  isPaused?: boolean;
  isEnded?: boolean;
  error?: string | null;
  onRetry: () => void;
}

export function VodPlaybackStatus({
  isLoading = false,
  isBuffering = false,
  isPaused = false,
  isEnded = false,
  error = null,
  onRetry,
}: VodPlaybackStatusProps) {
  const { t } = useTranslation();
  if (error)
    return (
      <div
        role="alert"
        className="flex shrink-0 items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
      >
        <AlertCircle className="size-5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{t("player:playbackError")}</p>
          <p className="text-xs text-muted-foreground wrap-break-word">
            {error}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-4" />
          {t("common:retry")}
        </Button>
      </div>
    );
  if (isLoading || isBuffering)
    return (
      <div
        role="status"
        className="flex shrink-0 items-center justify-center gap-2 py-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" />
        {t("common:loading")}
      </div>
    );
  if (isEnded)
    return (
      <div className="flex shrink-0 items-center justify-center gap-3 py-2">
        <CheckCircle2 className="size-4 text-primary" />
        <span className="text-sm text-muted-foreground">
          {t("player:playbackEnded")}
        </span>
        <Button variant="ghost" size="sm" onClick={onRetry}>
          {t("common:retry")}
        </Button>
      </div>
    );
  if (isPaused)
    return (
      <div className="flex shrink-0 items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
        <Pause className="size-4" />
        {t("player:pause")}
      </div>
    );
  return null;
}

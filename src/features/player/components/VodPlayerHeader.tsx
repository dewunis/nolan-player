import { AppTooltip } from "@/components/common/AppTooltip";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface VodPlayerHeaderProps {
  title: string;
  subtitle: string;
  disabled?: boolean;
  canPrevious?: boolean;
  canNext?: boolean;
  isFullscreen?: boolean;
  onBack: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onFullscreen?: () => void;
}

export function VodPlayerHeader({
  title,
  subtitle,
  disabled = false,
  canPrevious = false,
  canNext = false,
  isFullscreen = false,
  onBack,
  onPrevious,
  onNext,
  onFullscreen,
}: VodPlayerHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-background px-5">
      <AppTooltip content="Retour">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Retour"

          onClick={onBack}
        >
          <ArrowLeft className="size-5" />
        </Button>
      </AppTooltip>
      <div className="min-w-0 flex-1">
        <AppTooltip content={title}>
          <h1 className="truncate text-sm font-semibold">{title}</h1>
        </AppTooltip>
        <AppTooltip content={subtitle}>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </AppTooltip>
      </div>
      {onPrevious && (
        <AppTooltip content="Épisode précédent">
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled || !canPrevious}
            aria-label="Épisode précédent"

            onClick={onPrevious}
          >
            <ChevronLeft className="size-5" />
          </Button>
        </AppTooltip>
      )}
      {onNext && (
        <AppTooltip content="Épisode suivant">
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled || !canNext}
            aria-label="Épisode suivant"

            onClick={onNext}
          >
            <ChevronRight className="size-5" />
          </Button>
        </AppTooltip>
      )}
      {onFullscreen && (
        <AppTooltip
          content={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
        >
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}

            onClick={onFullscreen}
          >
            {isFullscreen ? (
              <Minimize className="size-5" />
            ) : (
              <Maximize className="size-5" />
            )}
          </Button>
        </AppTooltip>
      )}
    </header>
  );
}

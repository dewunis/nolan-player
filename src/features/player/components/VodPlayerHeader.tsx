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
      <Button
        variant="ghost"
        size="icon"
        aria-label="Retour"
        title="Retour"
        onClick={onBack}
      >
        <ArrowLeft className="size-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <h1 title={title} className="truncate text-sm font-semibold">
          {title}
        </h1>
        <p title={subtitle} className="truncate text-xs text-muted-foreground">
          {subtitle}
        </p>
      </div>
      {onPrevious && (
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled || !canPrevious}
          aria-label="Épisode précédent"
          title="Épisode précédent"
          onClick={onPrevious}
        >
          <ChevronLeft className="size-5" />
        </Button>
      )}
      {onNext && (
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled || !canNext}
          aria-label="Épisode suivant"
          title="Épisode suivant"
          onClick={onNext}
        >
          <ChevronRight className="size-5" />
        </Button>
      )}
      {onFullscreen && (
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
          title={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
          onClick={onFullscreen}
        >
          {isFullscreen ? (
            <Minimize className="size-5" />
          ) : (
            <Maximize className="size-5" />
          )}
        </Button>
      )}
    </header>
  );
}

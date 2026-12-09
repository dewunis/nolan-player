import {
    AlertCircle,
    CirclePause,
    LoaderCircle,
    RefreshCw,
    Square,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Icon } from "@/components/common/Icon";

interface LivePlaybackStatusProps {
    connected: boolean;
    surfaceReady: boolean;
    isLoading: boolean;
    isPlaying: boolean;
    isPaused: boolean;
    isBuffering: boolean;
    isStopped: boolean;
    error: string | null;
    onRetry: () => void;
}

export function LivePlaybackStatus({
    connected,
    surfaceReady,
    isLoading,
    isPlaying,
    isPaused,
    isBuffering,
    isStopped,
    error,
    onRetry,
}: LivePlaybackStatusProps) {
    if (error) {
        return (
            <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
            >
                <Icon
                    icon={AlertCircle}
                    className="mt-0.5 size-5 shrink-0 text-destructive"
                />

                <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-destructive">
                        Erreur de lecture
                    </p>

                    <p className="mt-1 break-words text-xs text-muted-foreground">
                        {error}
                    </p>
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={onRetry}
                    disabled={!connected || !surfaceReady}
                >
                    <Icon
                        icon={RefreshCw}
                        className="size-4"
                    />

                    Réessayer
                </Button>
            </div>
        );
    }

    if (!connected || isLoading || isBuffering) {
        return (
            <div
                role="status"
                className="flex items-center gap-2 rounded-lg border bg-card px-3 py-3"
            >
                <Icon
                    icon={LoaderCircle}
                    className="size-4 animate-spin text-primary"
                />

                <span className="text-sm text-muted-foreground">
                    {!connected
                        ? "Connexion au moteur vidéo..."
                        : !surfaceReady
                            ? "Initialisation de la surface vidéo..."
                            : isBuffering
                                ? "Mise en mémoire tampon..."
                                : "Connexion à la chaîne..."}
                </span>
            </div>
        );
    }

    if (isPlaying) {
        return (
            <div className="flex items-center justify-between">
                <Badge variant="secondary">
                    <span className="size-2 rounded-full bg-green-500" />

                    Lecture en cours
                </Badge>

                <span className="text-xs text-muted-foreground">
                    Lecture en direct
                </span>
            </div>
        );
    }

    if (isPaused) {
        return (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Icon
                    icon={CirclePause}
                    className="size-4"
                />

                Lecture en pause
            </div>
        );
    }

    if (isStopped) {
        return (
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Icon
                        icon={Square}
                        className="size-4"
                    />

                    Lecture arrêtée
                </div>

                <Button
                    size="sm"
                    variant="outline"
                    onClick={onRetry}
                >
                    Relancer
                </Button>
            </div>
        );
    }

    return null;
}
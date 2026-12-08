import {
    RefreshCw,
    CheckCircle2,
    Circle,
    LoaderCircle,
} from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import { Progress } from "@/components/ui/progress";
import { Icon } from "@/components/common/Icon";

import { cn } from "@/lib/utils";

import type {
    SyncProgress,
    SyncStage,
} from "@/core/iptv/types";

type SyncProgressDialogProps = {
    open: boolean;
    playlistName: string;
    progress: SyncProgress | null;
};

const steps: {
    stage: SyncStage;
    label: string;
}[] = [
        {
            stage: "authenticating",
            label: "Vérification de l'abonnement",
        },
        {
            stage: "downloading",
            label: "Téléchargement du catalogue",
        },
        {
            stage: "persisting",
            label: "Enregistrement des données",
        },
        {
            stage: "completed",
            label: "Finalisation",
        },
    ];

function SyncProgressDialog({
    open,
    playlistName,
    progress,
}: SyncProgressDialogProps) {
    const currentStage =
        progress?.stage ?? "idle";

    const percentage =
        progress?.progress ?? 0;

    const currentIndex = steps.findIndex(
        (step) => step.stage === currentStage
    );

    return (
        <Dialog
            open={open}
            onOpenChange={() => { }}
        >
            <DialogContent
                showCloseButton={false}
                className="sm:max-w-md"
            >
                <DialogHeader className="items-center text-center">
                    <div className="
                        mb-3 flex size-16
                        items-center justify-center
                        rounded-2xl bg-primary/10
                    ">
                        <Icon
                            icon={RefreshCw}
                            className="
                                size-8 animate-spin
                                text-primary
                            "
                        />
                    </div>

                    <DialogTitle>
                        Synchronisation de la playlist
                    </DialogTitle>

                    <DialogDescription>
                        {playlistName}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-3">
                    <div className="space-y-3">
                        <div className="
                            flex items-center
                            justify-between text-sm
                        ">
                            <span className="text-muted-foreground">
                                Progression
                            </span>

                            <span className="font-semibold">
                                {percentage}%
                            </span>
                        </div>

                        <Progress
                            value={percentage}
                            className="h-2"
                        />

                        <p className="
                            text-sm text-muted-foreground
                        ">
                            {progress?.message ??
                                "Préparation de la synchronisation..."}
                        </p>
                    </div>

                    <div className="
                        space-y-4 rounded-xl
                        border bg-muted/30 p-4
                    ">
                        {steps.map((step, index) => {
                            const completed =
                                currentStage === "completed" ||
                                index < currentIndex;

                            const active =
                                !completed &&
                                index === currentIndex;

                            const StepIcon = completed
                                ? CheckCircle2
                                : active
                                    ? LoaderCircle
                                    : Circle;

                            return (
                                <div
                                    key={step.stage}
                                    className="flex items-center gap-3"
                                >
                                    <Icon
                                        icon={StepIcon}
                                        className={cn(
                                            "size-5 shrink-0",
                                            completed &&
                                            "text-emerald-500",
                                            active &&
                                            "animate-spin text-primary",
                                            !completed &&
                                            !active &&
                                            "text-muted-foreground/40"
                                        )}
                                    />

                                    <span
                                        className={cn(
                                            "text-sm",
                                            completed || active
                                                ? "text-foreground"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        {step.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <p className="
                    text-center text-xs
                    text-muted-foreground
                ">
                    Veuillez ne pas fermer l'application
                    pendant la synchronisation.
                </p>
            </DialogContent>
        </Dialog>
    );
}

export { SyncProgressDialog };
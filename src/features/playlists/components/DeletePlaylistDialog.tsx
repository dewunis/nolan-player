import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/common/Icon";
import { LoaderCircle } from "lucide-react";

import type { Playlist } from "../types/playlist";

type DeletePlaylistDialogProps = {
    playlist: Playlist | null;
    isDeleting: boolean;
    error: string;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => Promise<void>;
};

function DeletePlaylistDialog({
    playlist,
    isDeleting,
    error,
    onOpenChange,
    onConfirm,
}: DeletePlaylistDialogProps) {
    return (
        <AlertDialog
            open={playlist !== null}
            onOpenChange={onOpenChange}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Supprimer cette liste de lecture ?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        La playlist « {playlist?.name} » sera
                        définitivement supprimée de Nolan Player.
                        Cette action ne résilie pas votre abonnement
                        auprès de votre fournisseur IPTV.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                {error && (
                    <div
                        role="alert"
                        className="
                            rounded-lg border
                            border-destructive/20
                            bg-destructive/10
                            p-3 text-sm text-destructive
                        "
                    >
                        {error}
                    </div>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel
                        disabled={isDeleting}
                        className="h-11 px-6"
                    >
                        Annuler
                    </AlertDialogCancel>

                    <Button
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={onConfirm}
                        className="h-11 px-6"
                    >
                        {isDeleting && (
                            <Icon
                                icon={LoaderCircle}
                                className="size-4 animate-spin"
                            />
                        )}

                        {isDeleting ? "Suppression..." : "Supprimer"}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export { DeletePlaylistDialog };
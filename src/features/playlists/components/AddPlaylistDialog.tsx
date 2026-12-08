import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/common/PasswordInput";

import {
    Field,
    FieldLabel,
    FieldError,
} from "@/components/ui/field";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    playlistSchema,
    type PlaylistFormValues,
} from "../schemas/playlist.schema";

import { usePlaylistStore } from "../stores/usePlaylistStore";

type AddPlaylistDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const DEFAULT_VALUES: PlaylistFormValues = {
    name: "",
    serverUrl: "",
    username: "",
    password: "",
};

function AddPlaylistDialog({
    open,
    onOpenChange,
}: AddPlaylistDialogProps) {
    const addPlaylist = usePlaylistStore(
        (state) => state.addPlaylist
    );

    const form = useForm<PlaylistFormValues>({
        resolver: zodResolver(playlistSchema),
        defaultValues: DEFAULT_VALUES,
        mode: "onTouched",
    });

    const { isSubmitting, errors } = form.formState;

    function handleOpenChange(open: boolean) {
        if (isSubmitting) return;

        if (!open) {
            form.reset();
        }

        onOpenChange(open);
    }

    async function onSubmit(values: PlaylistFormValues) {
        form.clearErrors("root");

        try {
            await addPlaylist(values);

            form.reset();
            onOpenChange(false);
        } catch (error) {
            form.setError("root", {
                type: "server",

                message:
                    error instanceof Error
                        ? error.message
                        : "Impossible d'enregistrer la playlist.",
            });
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >
            <DialogContent className="gap-8 p-8 sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-semibold">
                        Ajouter une liste de lecture
                    </DialogTitle>

                    <DialogDescription>
                        Renseignez les informations fournies
                        par votre fournisseur IPTV.
                    </DialogDescription>
                </DialogHeader>

                <form
                    noValidate
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-8"
                >
                    <div className="grid grid-cols-2 gap-x-6 gap-y-6">

                        {/* Playlist name */}
                        <Controller
                            name="name"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="playlist-name">
                                        Nom de la liste de lecture
                                    </FieldLabel>

                                    <Input
                                        {...field}
                                        id="playlist-name"
                                        placeholder="Ma playlist IPTV"
                                        aria-invalid={fieldState.invalid}
                                        disabled={isSubmitting}
                                        className="h-12 text-base"
                                    />

                                    {fieldState.invalid && (
                                        <FieldError
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />

                        {/* Server URL */}
                        <Controller
                            name="serverUrl"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="playlist-server">
                                        URL + Port
                                    </FieldLabel>

                                    <Input
                                        {...field}
                                        id="playlist-server"
                                        type="url"
                                        placeholder="https://server.example.com:8080"
                                        aria-invalid={fieldState.invalid}
                                        disabled={isSubmitting}
                                        className="h-12 text-base"
                                    />

                                    {fieldState.invalid && (
                                        <FieldError
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />

                        {/* Username */}
                        <Controller
                            name="username"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="playlist-username">
                                        Nom d'utilisateur
                                    </FieldLabel>

                                    <Input
                                        {...field}
                                        id="playlist-username"
                                        placeholder="Nom d'utilisateur"
                                        autoComplete="username"
                                        aria-invalid={fieldState.invalid}
                                        disabled={isSubmitting}
                                        className="h-12 text-base"
                                    />

                                    {fieldState.invalid && (
                                        <FieldError
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />

                        {/* Password */}
                        <Controller
                            name="password"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="playlist-password">
                                        Mot de passe
                                    </FieldLabel>

                                    <PasswordInput
                                        {...field}
                                        id="playlist-password"
                                        placeholder="Mot de passe"
                                        autoComplete="current-password"
                                        aria-invalid={fieldState.invalid}
                                        disabled={isSubmitting}
                                        className="h-12 text-base"
                                    />

                                    {fieldState.invalid && (
                                        <FieldError
                                            errors={[fieldState.error]}
                                        />
                                    )}
                                </Field>
                            )}
                        />
                    </div>

                    {errors.root?.message && (
                        <p
                            role="alert"
                            className="
                                rounded-lg border
                                border-destructive/20
                                bg-destructive/10 p-3
                                text-sm text-destructive
                            "
                        >
                            {errors.root.message}
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isSubmitting}
                            onClick={() => handleOpenChange(false)}
                            className="h-11 px-6"
                        >
                            Annuler
                        </Button>

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-11 px-6"
                        >
                            {isSubmitting && (
                                <Icon
                                    icon={LoaderCircle}
                                    className="size-4 animate-spin"
                                />
                            )}

                            {isSubmitting
                                ? "Vérification..."
                                : "Ajouter la playlist"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export { AddPlaylistDialog };
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { Icon } from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/common/PasswordInput";

import { Field, FieldLabel, FieldError } from "@/components/ui/field";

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
import { useTranslation } from "react-i18next";
import { translateErrorMessage } from "@/infra/i18n/translate-error";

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

function AddPlaylistDialog({ open, onOpenChange }: AddPlaylistDialogProps) {
  const { t } = useTranslation();
  const addPlaylist = usePlaylistStore((state) => state.addPlaylist);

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
            ? translateErrorMessage(error.message)
            : t("common:error"),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-8 p-8 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold">
            {t("ui:playlists.add")}
          </DialogTitle>

          <DialogDescription>
            {t("ui:playlistForm.description")}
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
                    {t("ui:playlistForm.name")}
                  </FieldLabel>

                  <Input
                    {...field}
                    id="playlist-name"
                    placeholder={t("ui:playlistForm.namePlaceholder")}
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                    className="h-12 text-base"
                  />

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error && {
                          ...fieldState.error,
                          message: translateErrorMessage(
                            fieldState.error.message,
                          ),
                        },
                      ]}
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
                    {t("ui:playlistForm.server")}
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
                      errors={[
                        fieldState.error && {
                          ...fieldState.error,
                          message: translateErrorMessage(
                            fieldState.error.message,
                          ),
                        },
                      ]}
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
                    {t("ui:playlistForm.username")}
                  </FieldLabel>

                  <Input
                    {...field}
                    id="playlist-username"
                    placeholder={t("ui:playlistForm.username")}
                    autoComplete="username"
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                    className="h-12 text-base"
                  />

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error && {
                          ...fieldState.error,
                          message: translateErrorMessage(
                            fieldState.error.message,
                          ),
                        },
                      ]}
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
                    {t("ui:playlistForm.password")}
                  </FieldLabel>

                  <PasswordInput
                    {...field}
                    id="playlist-password"
                    placeholder={t("ui:playlistForm.password")}
                    autoComplete="current-password"
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                    className="h-12 text-base"
                  />

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error && {
                          ...fieldState.error,
                          message: translateErrorMessage(
                            fieldState.error.message,
                          ),
                        },
                      ]}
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
              {t("ui:playlistForm.cancel")}
            </Button>

            <Button type="submit" disabled={isSubmitting} className="h-11 px-6">
              {isSubmitting && (
                <Icon icon={LoaderCircle} className="size-4 animate-spin" />
              )}

              {isSubmitting
                ? t("ui:playlistForm.checking")
                : t("ui:playlistForm.add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { AddPlaylistDialog };

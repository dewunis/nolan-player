import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { getVersion } from "@tauri-apps/api/app";
import { RefreshCw, Trash2 } from "lucide-react";

import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/app/providers/ThemeProvider";
import { usePlaylistStore } from "@/features/playlists";
import { usePreferencesStore } from "@/features/settings";
import { usePlaylistSync } from "@/features/iptv/hooks/usePlaylistSync";
import { useActivityCounts, useHistoryMutation } from "@/features/history";
import { playlistRepository } from "@/infra/playlists/tauri-playlist.repository";
import type { MediaType } from "@/core/iptv/catalog.types";
import { useTranslation } from "react-i18next";
import i18n from "@/infra/i18n/i18n";

type HistoryTarget = MediaType | null;

function formatSyncDate(
  value: number | null | undefined,
  timeFormat: "24h" | "12h",
) {
  if (value == null || value === 0) return i18n.t("ui:general.never");
  const date = new Date(value * 1000);
  if (!Number.isFinite(value) || value < 0 || Number.isNaN(date.getTime())) {
    return "Date indisponible";
  }
  return new Intl.DateTimeFormat(
    i18n.language.startsWith("en") ? "en-US" : "fr-FR",
    {
      dateStyle: "medium",
      timeStyle: "short",
      hour12: timeFormat === "12h",
    },
  ).format(date);
}

function Settings() {
  const { t } = useTranslation();
  const language = i18n.language.startsWith("en") ? "en" : "fr";
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);
  const playlists = usePlaylistStore((state) => state.playlists);
  const { timeFormat, liveStreamFormat, setTimeFormat, setLiveStreamFormat } =
    usePreferencesStore();
  const sync = usePlaylistSync();
  const history = useHistoryMutation();
  const activityCounts = useActivityCounts();
  const [historyTarget, setHistoryTarget] = useState<HistoryTarget>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [playlist, setPlaylist] = useState(
    playlists.find((item) => item.id === playlistId),
  );

  useEffect(() => {
    let disposed = false;
    void getVersion()
      .then((value) => {
        if (!disposed) setVersion(value);
      })
      .catch(() => {
        if (!disposed) setVersion(null);
      });
    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    if (!playlistId) {
      setPlaylist(undefined);
      return;
    }
    setPlaylist(playlists.find((item) => item.id === playlistId));
    void playlistRepository
      .findById(playlistId)
      .then((value) => {
        if (value) setPlaylist(value);
      })
      .catch(() => undefined);
  }, [playlistId, playlists]);

  const activePlaylist = playlists.find((item) => item.id === playlistId);
  const isSyncing = sync.isPending && sync.variables === playlistId;

  function refreshCatalog() {
    if (playlistId && !sync.isPending) sync.mutate(playlistId);
  }

  function clearHistory() {
    if (!historyTarget) return;
    history.clearType(historyTarget);
    setHistoryTarget(null);
  }

  function historyIsEmpty(type: MediaType) {
    if (!activityCounts.isFetched) return false;
    const count =
      type === "live"
        ? activityCounts.data?.liveRecent
        : type === "movie"
          ? activityCounts.data?.movieRecent
          : activityCounts.data?.seriesRecent;
    return count === 0;
  }

  return (
    <div className="h-full min-h-0 overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-8 p-6 lg:p-10">
        <header className="flex items-start gap-4">
          <BackButton />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {t("settings:title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("ui:general.essentialPreferences")}
            </p>
          </div>
        </header>
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings:appearance")}</CardTitle>
              <CardDescription>
                {t("ui:general.themeDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-3">
              <label className="grid gap-2 text-sm font-medium">
                {t("settings:theme")}
                <Select
                  value={theme}
                  onValueChange={(value) => {
                    if (value === "dark" || value === "light") setTheme(value);
                  }}
                >
                  <SelectTrigger className="h-11 w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">{t("settings:dark")}</SelectItem>
                    <SelectItem value="light">{t("settings:light")}</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                {t("common:language")}
                <Select
                  value={language}
                  onValueChange={(value) => {
                    if (value === "fr" || value === "en")
                      void i18n.changeLanguage(value);
                  }}
                >
                  <SelectTrigger className="h-11 w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">{t("common:french")}</SelectItem>
                    <SelectItem value="en">{t("common:english")}</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                {t("settings:timeFormat")}
                <Select
                  value={timeFormat}
                  onValueChange={(value) => {
                    if (value === "24h" || value === "12h")
                      setTimeFormat(value);
                  }}
                >
                  <SelectTrigger className="h-11 w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24h">{t("settings:hours24")}</SelectItem>
                    <SelectItem value="12h">{t("settings:hours12")}</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings:playlist")}</CardTitle>
              <CardDescription>
                {t("ui:general.playlistDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-4">
                <div>
                  <p className="font-medium">
                    {activePlaylist?.name ?? "Aucune playlist"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("settings:lastSync", {
                      date: formatSyncDate(playlist?.lastSyncedAt, timeFormat),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => navigate("/playlists")}
                  >
                    {t("settings:changePlaylist")}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={refreshCatalog}
                    disabled={!playlistId || isSyncing}
                  >
                    <RefreshCw
                      className={isSyncing ? "size-4 animate-spin" : "size-4"}
                    />
                    {isSyncing
                      ? t("settings:syncing")
                      : t("settings:refreshCatalog")}
                  </Button>
                </div>
              </div>
              {(sync.error || sync.isSuccess) &&
                sync.variables === playlistId && (
                  <p
                    role="status"
                    className={
                      sync.error
                        ? "text-sm text-destructive"
                        : "text-sm text-primary"
                    }
                  >
                    {sync.error
                      ? "La synchronisation a échoué. Réessayez."
                      : "Catalogue actualisé."}
                  </p>
                )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings:playback")}</CardTitle>
              <CardDescription>
                {t("ui:general.streamDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label className="grid max-w-sm gap-2 text-sm font-medium">
                {t("settings:streamFormat")}
                <Select
                  value={liveStreamFormat}
                  onValueChange={(value) => {
                    if (value === "ts" || value === "m3u8")
                      setLiveStreamFormat(value);
                  }}
                >
                  <SelectTrigger className="h-11 w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ts">MPEG-TS</SelectItem>
                    <SelectItem value="m3u8">HLS</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings:history")}</CardTitle>
              <CardDescription>
                {t("settings:historyDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {(["live", "movie", "series"] as const).map((type) => (
                <Button
                  key={type}
                  className="h-11 text-base"
                  variant="outline"
                  onClick={() => setHistoryTarget(type)}
                  disabled={
                    !playlistId || history.isPending || historyIsEmpty(type)
                  }
                >
                  <Trash2 className="size-4" />
                  {t("settings:clearHistory", {
                    type:
                      type === "live"
                        ? t("common:live")
                        : type === "movie"
                          ? t("common:movies")
                          : t("common:series"),
                  })}{" "}
                  {type === "live"
                    ? "les chaînes"
                    : type === "movie"
                      ? "les films"
                      : "les séries"}
                </Button>
              ))}
            </CardContent>
            {history.error && (
              <p role="alert" className="px-6 pb-4 text-sm text-destructive">
                {t("settings:historyError")}
              </p>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("settings:about")}</CardTitle>
              <CardDescription>
                {t("ui:general.aboutDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p className="flex flex-wrap justify-between gap-2">
                <span>{t("settings:application")}</span>
                <span className="font-medium text-foreground">
                  Nolan Player
                </span>
              </p>
              <Separator />
              <p className="flex flex-wrap justify-between gap-2">
                <span>{t("settings:version")}</span>
                <span className="font-medium text-foreground">
                  {version ?? "Indisponible"}
                </span>
              </p>
              <p className="flex flex-wrap justify-between gap-2">
                <span>{t("settings:playerEngine")}</span>
                <span className="font-medium text-foreground">libmpv</span>
              </p>
              <Separator />
              <p className="flex flex-wrap justify-between gap-2">
                <span>Développé par</span>
                <span className="font-medium text-foreground">
                  Afanwoubo Kwassi Honore
                </span>
              </p>
              <p className="flex flex-wrap justify-between gap-2">
                <span>{t("settings:contact")}</span>
                <span className="select-text break-all font-medium text-foreground">
                  afanwouboh@gmail.com
                </span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      <AlertDialog
        open={historyTarget !== null}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("settings:clearHistoryTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Les lectures et progressions de cette catégorie seront supprimées
              pour la playlist active. Les favoris restent conservés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={clearHistory}>
              {t("common:clear")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { Settings };

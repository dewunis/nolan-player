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

type HistoryTarget = MediaType | null;

function formatSyncDate(
  value: number | null | undefined,
  timeFormat: "24h" | "12h",
) {
  if (value == null || value === 0) return "Jamais";
  const date = new Date(value * 1000);
  if (!Number.isFinite(value) || value < 0 || Number.isNaN(date.getTime())) {
    return "Date indisponible";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    hour12: timeFormat === "12h",
  }).format(date);
}

function Settings() {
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
          <BackButton label="Retour" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Préférences essentielles de Nolan Player.
            </p>
          </div>
        </header>
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Apparence</CardTitle>
              <CardDescription>
                Le thème est appliqué immédiatement et conservé sur cet
                appareil.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium">
                Thème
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
                    <SelectItem value="dark">Sombre</SelectItem>
                    <SelectItem value="light">Clair</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Format de l'heure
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
                    <SelectItem value="24h">24 heures</SelectItem>
                    <SelectItem value="12h">12 heures</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Playlist</CardTitle>
              <CardDescription>
                Playlist active et synchronisation du catalogue local.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-4">
                <div>
                  <p className="font-medium">
                    {activePlaylist?.name ?? "Aucune playlist"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Dernière synchronisation :{" "}
                    {formatSyncDate(playlist?.lastSyncedAt, timeFormat)}
                  </p>
                </div>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/playlists")}
                >
                  Changer de playlist
                </Button>
              </div>
              <Button
                size="lg"
                variant="outline"
                onClick={refreshCatalog}
                disabled={!playlistId || isSyncing}
              >
                <RefreshCw
                  className={isSyncing ? "size-4 animate-spin" : "size-4"}
                />
                {isSyncing ? "Synchronisation..." : "Actualiser le catalogue"}
              </Button>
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
              <CardTitle>Lecture</CardTitle>
              <CardDescription>
                Le format Live TV sera utilisé lors de la prochaine demande de
                lecture.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label className="grid max-w-sm gap-2 text-sm font-medium">
                Format des flux Live TV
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
              <CardTitle>Historique</CardTitle>
              <CardDescription>
                Ces actions concernent uniquement la playlist active et
                suppriment aussi les progressions associées.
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
                  Effacer{" "}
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
                Impossible d'effacer l'historique. Réessayez.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>À propos</CardTitle>
              <CardDescription>
                Informations de l'installation actuelle.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p className="flex flex-wrap justify-between gap-2">
                <span>Application</span>
                <span className="font-medium text-foreground">
                  Nolan Player
                </span>
              </p>
              <Separator />
              <p className="flex flex-wrap justify-between gap-2">
                <span>Version</span>
                <span className="font-medium text-foreground">
                  {version ?? "Indisponible"}
                </span>
              </p>
              <p className="flex flex-wrap justify-between gap-2">
                <span>Moteur de lecture</span>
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
                <span>Contact</span>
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
            <AlertDialogTitle>Effacer cet historique ?</AlertDialogTitle>
            <AlertDialogDescription>
              Les lectures et progressions de cette catégorie seront supprimées
              pour la playlist active. Les favoris restent conservés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={clearHistory}>
              Effacer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { Settings };

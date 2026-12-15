import { MoviesContent } from "@/features/movies";

import { usePlaylistStore } from "@/features/playlists";

import { Film } from "lucide-react";
import { useTranslation } from "react-i18next";

export function Movies() {
  const { t } = useTranslation();
  const playlistId = usePlaylistStore((state) => state.activePlaylistId);

  if (!playlistId) {
    return (
      <div
        className="
          flex h-full min-h-0 flex-col
          items-center justify-center
          gap-4 p-6 text-center
        "
      >
        <div
          className="
            flex size-16 items-center
            justify-center rounded-full
            bg-muted text-muted-foreground
          "
        >
          <Film className="size-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold">{t("home:noPlaylist")}</h2>

          <p className="text-sm text-muted-foreground">
            {t("content:choosePlaylist")}
          </p>
        </div>
      </div>
    );
  }

  return <MoviesContent key={playlistId} />;
}

type HomeFooterProps = {
  playlistName: string;
  expiresAt: string;
  version: string;
};

import { useTranslation } from "react-i18next";

function HomeFooter({ playlistName, expiresAt, version }: HomeFooterProps) {
  const { t } = useTranslation();
  return (
    <footer className="flex w-full items-end justify-between text-sm text-muted-foreground">
      <div className="space-y-1">
        <p>
          {t("home:currentPlaylist")}{" "}
          <span className="font-medium text-foreground">{playlistName}</span>
        </p>

        <p>
          {t("home:playlistExpiration")}{" "}
          <span className="font-medium text-foreground">{expiresAt}</span>
        </p>
      </div>

      <span>{t("home:version", { version })}</span>
    </footer>
  );
}

export { HomeFooter };

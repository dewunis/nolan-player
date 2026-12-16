import { BackButton } from "@/components/common/BackButton";
import { useTranslation } from "react-i18next";

function PlaylistsHeader() {
  const { t } = useTranslation();
  return (
    <header className="flex items-center justify-between">
      <BackButton label={t("common:playlists")} to="/" />
    </header>
  );
}

export { PlaylistsHeader };

import { HomeQuickAction } from "./HomeQuickAction";
import { HOME_QUICK_ACTIONS } from "../constants/home-navigation";
import { useTranslation } from "react-i18next";

function HomeQuickActions() {
  const { t } = useTranslation();
  return (
    <nav className="grid h-full grid-rows-4 gap-3">
      {HOME_QUICK_ACTIONS.map((action) => (
        <HomeQuickAction
          key={action.id}
          title={t(
            `common:${action.id === "search" ? "search" : action.id === "playlists" ? "playlists" : action.id === "favorites" ? "favorites" : "settings"}`,
          )}
          icon={action.icon}
          to={action.to}
        />
      ))}
    </nav>
  );
}

export { HomeQuickActions };

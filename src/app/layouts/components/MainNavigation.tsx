import { useLocation, useNavigate } from "react-router";

import { Tv, Film, Clapperboard } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Icon } from "@/components/common/Icon";
import { useTranslation } from "react-i18next";

const navigationItems = [
  {
    key: "live",
    path: "/live",
    icon: Tv,
  },
  {
    key: "movies",
    path: "/movies",
    icon: Film,
  },
  {
    key: "series",
    path: "/series",
    icon: Clapperboard,
  },
];

function MainNavigation() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const activePath =
    navigationItems.find(
      (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
    )?.path ?? null;

  return (
    <Tabs
      value={activePath}
      onValueChange={(value) => {
        if (typeof value === "string") {
          navigate(value);
        }
      }}
      className="shrink-0"
    >
      <TabsList
        className="
                group-data-horizontal/tabs:h-10
                gap-1 p-1
            "
      >
        {navigationItems.map((item) => (
          <TabsTrigger
            key={item.path}
            value={item.path}
            className="
                            h-full min-w-28
                            gap-2 px-4
                        "
          >
            <Icon icon={item.icon} className="size-4" />

            {t(`common:${item.key}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export { MainNavigation };

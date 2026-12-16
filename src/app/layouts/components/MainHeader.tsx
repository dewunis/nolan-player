import { BackButton } from "@/components/common/BackButton";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { SearchInput } from "@/components/common/SearchInput";
import { useLocation, useSearchParams } from "react-router";

import { MainNavigation } from "./MainNavigation";
import { useTranslation } from "react-i18next";

function MainHeader() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const searchLabel =
    pathname === "/live"
      ? t("navigation:searchChannel")
      : pathname === "/movies"
        ? t("navigation:searchMovie")
        : pathname === "/series"
          ? t("navigation:searchSeries")
          : null;

  return (
    <header className="flex h-20 shrink-0 items-center justify-between gap-6 border-b bg-background px-6">
      <div className="flex items-center gap-3">
        <BackButton label={t("common:home")} to="/" />
        <MainNavigation />
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
        {searchLabel && (
          <SearchInput
            value={params.get("q") ?? ""}
            placeholder={searchLabel}
            containerClassName="max-w-xs"
            onChange={(event) => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set("q", event.target.value);
              else next.delete("q");
              setParams(next, { replace: true });
            }}
          />
        )}
        <ThemeToggleButton />
      </div>
    </header>
  );
}

export { MainHeader };

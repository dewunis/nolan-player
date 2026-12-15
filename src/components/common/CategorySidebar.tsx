import { AppTooltip } from "@/components/common/AppTooltip";
import { useMemo, useState } from "react";

import { LayoutGrid, FolderOpen, History, Heart } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/common/SearchInput";
import { Skeleton } from "@/components/ui/skeleton";

import { Icon } from "@/components/common/Icon";
import { VirtualList } from "@/components/common/VirtualList";

import { cn } from "@/lib/utils";

import type { CatalogCategory } from "@/core/iptv/catalog.types";
import { useTranslation } from "react-i18next";

export type SpecialCategoryType = "recent" | "favorites";

export interface SpecialCategory {
  type: SpecialCategoryType;
  label: string;
  count?: number;
}

type CategorySidebarProps = {
  categories: CatalogCategory[];

  selectedCategoryId: string | null;

  onSelect: (categoryId: string | null) => void;

  specialCategories?: SpecialCategory[];

  selectedSpecialCategory?: SpecialCategoryType | null;

  onSelectSpecialCategory?: (category: SpecialCategoryType) => void;

  total?: number;

  isLoading?: boolean;

  error?: Error | null;

  onRetry?: () => void;

  allLabel?: string;

  className?: string;

  onClearHistory?: () => void;

  clearHistoryDisabled?: boolean;

  onClearAllHistory?: () => void;
};

const SPECIAL_CATEGORY_ICONS = {
  recent: History,
  favorites: Heart,
};

function CategorySidebar({
  categories,

  selectedCategoryId,

  onSelect,

  specialCategories = [],

  selectedSpecialCategory = null,

  onSelectSpecialCategory,

  total,

  isLoading = false,

  error,

  onRetry,

  allLabel = "Tous les contenus",

  className,
  onClearHistory,
  clearHistoryDisabled = false,
  onClearAllHistory,
}: CategorySidebarProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [clearTarget, setClearTarget] = useState<"type" | "all" | null>(null);

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return categories.filter((category) =>
      category.name.toLocaleLowerCase().includes(normalizedSearch),
    );
  }, [categories, search]);

  const recentCategory = specialCategories.find(
    (category) => category.type === "recent",
  );

  const favoritesCategory = specialCategories.find(
    (category) => category.type === "favorites",
  );

  const isAllSelected =
    selectedCategoryId === null && selectedSpecialCategory === null;

  function renderSpecialCategory(category: SpecialCategory) {
    const selected = selectedSpecialCategory === category.type;

    return (
      <Button
        key={category.type}
        variant="ghost"
        aria-pressed={selected}
        disabled={!onSelectSpecialCategory}
        onClick={() => onSelectSpecialCategory?.(category.type)}
        className={cn(
          "h-11 w-full justify-start gap-3 px-3",
          selected && "bg-accent text-accent-foreground",
        )}
      >
        <Icon
          icon={SPECIAL_CATEGORY_ICONS[category.type]}
          className="size-4 shrink-0"
        />

        <span className="min-w-0 flex-1 truncate text-left">
          {category.label}
        </span>

        {category.count !== undefined && (
          <span className="text-xs tabular-nums opacity-70">
            {category.count.toLocaleString("fr-FR")}
          </span>
        )}
      </Button>
    );
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 min-w-0 flex-col",
        "border-r bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      <div className="shrink-0 space-y-4 p-4">
        <h2 className="text-lg font-semibold">
          {t("content:categories", { defaultValue: "Categories" })}
        </h2>

        <SearchInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("search:placeholder")}
          aria-label={t("search:inCatalog")}
        />

        <div className="flex flex-col gap-1">
          {recentCategory && renderSpecialCategory(recentCategory)}

          <Button
            variant="ghost"
            aria-pressed={isAllSelected}
            onClick={() => onSelect(null)}
            className={cn(
              "h-11 w-full justify-start gap-3 px-3",
              isAllSelected && "bg-accent text-accent-foreground",
            )}
          >
            <Icon icon={LayoutGrid} className="size-4 shrink-0" />

            <span className="min-w-0 flex-1 truncate text-left">
              {allLabel}
            </span>

            {total !== undefined && (
              <span className="text-xs tabular-nums opacity-70">
                {total.toLocaleString("fr-FR")}
              </span>
            )}
          </Button>

          {favoritesCategory && renderSpecialCategory(favoritesCategory)}
        </div>
      </div>

      {isLoading ? (
        <div
          className="
            min-h-0 flex-1 space-y-1
            overflow-hidden px-4
          "
        >
          {Array.from({ length: 10 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="flex-1 space-y-3 p-4">
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>

          <Button variant="outline" onClick={onRetry}>
            {t("common:retry")}
          </Button>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div
          className="
            flex-1 px-3 py-6 text-center
            text-sm text-muted-foreground
          "
        >
          {t("content:noCategories", { defaultValue: "No categories found." })}
        </div>
      ) : (
        <VirtualList
          key={search}
          items={filteredCategories}
          itemHeight={48}
          overscan={8}
          getItemKey={(category) => category.categoryId}
          renderItem={(category) => {
            const selected =
              selectedSpecialCategory === null &&
              selectedCategoryId === category.categoryId;

            return (
              <div className="h-full px-4 pb-1">
                <AppTooltip content={category.name}>
                  <Button
                    variant="ghost"
                    aria-pressed={selected}
                    onClick={() => onSelect(category.categoryId)}

                    className={cn(
                      "h-11 w-full justify-start",
                      "gap-3 px-3 text-left",
                      selected && "bg-accent text-accent-foreground",
                    )}
                  >
                    <Icon icon={FolderOpen} className="size-4 shrink-0" />

                    <span className="min-w-0 truncate">{category.name}</span>
                  </Button>
                </AppTooltip>
              </div>
            );
          }}
        />
      )}

      <div
        className="
          shrink-0 border-t p-4
          text-xs text-muted-foreground
        "
      >
        {t("extra:catalog.categories", { count: categories.length })}
      </div>
      {onClearHistory && selectedSpecialCategory === "recent" && (
        <div className="mx-4 mb-3 flex flex-col gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2 text-muted-foreground hover:bg-transparent"
            disabled={clearHistoryDisabled}
            onClick={() => setClearTarget("type")}
          >
            Effacer ce type
          </Button>
          {onClearAllHistory && (
            <Button
              variant="ghost"
              size="sm"
              className="justify-start text-xs text-muted-foreground hover:bg-transparent"
              disabled={clearHistoryDisabled}
              onClick={() => setClearTarget("all")}
            >
              Effacer tout l’historique
            </Button>
          )}
        </div>
      )}
      <AlertDialog
        open={clearTarget !== null}
        onOpenChange={(open) => {
          if (!open) setClearTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {clearTarget === "all"
                ? "Effacer tout l’historique ?"
                : "Effacer l’historique de ce type ?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {clearTarget === "all"
                ? "Toutes les lectures et progressions de la playlist active seront supprimées."
                : "Les lectures et progressions de cette catégorie seront supprimées pour la playlist active."}{" "}
              Les favoris seront conservés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common:cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={clearHistoryDisabled}
              onClick={() => {
                if (clearTarget === "all") onClearAllHistory?.();
                else if (clearTarget === "type") onClearHistory?.();
                setClearTarget(null);
              }}
            >
              Effacer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}

export { CategorySidebar };

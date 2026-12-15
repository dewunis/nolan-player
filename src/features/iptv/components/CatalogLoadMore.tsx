import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { useCatalog } from "../hooks/useCatalog";
import { useTranslation } from "react-i18next";

type CatalogLoadMoreProps = {
  catalog: ReturnType<typeof useCatalog>;
  label: string;
};

export function CatalogLoadMore({ catalog, label }: CatalogLoadMoreProps) {
  const { t } = useTranslation();
  if (!catalog.hasNextPage && !catalog.isFetchNextPageError) return null;

  return (
    <div className="flex flex-col items-center gap-2 pt-4">
      {catalog.isFetchNextPageError && (
        <p role="alert" className="text-sm text-destructive">
          {t("content:catalogError")}
        </p>
      )}
      <Button
        variant="outline"
        disabled={catalog.isFetching || catalog.isSearching}
        aria-label={`${catalog.isFetchNextPageError ? t("common:retry") : t("content:loadMore")} : ${label}`}
        onClick={() => {
          void (catalog.isFetchNextPageError
            ? catalog.retry()
            : catalog.loadMore());
        }}
      >
        {catalog.isFetchingNextPage && (
          <LoaderCircle className="size-4 animate-spin" />
        )}
        {catalog.isFetchingNextPage
          ? t("common:loading")
          : catalog.isFetchNextPageError
            ? t("common:retry")
            : t("content:loadMore")}
      </Button>
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {catalog.items.length.toLocaleString("fr-FR")} sur{" "}
        {catalog.total.toLocaleString("fr-FR")}
      </p>
    </div>
  );
}

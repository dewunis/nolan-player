import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { useCatalog } from "../hooks/useCatalog";

type CatalogLoadMoreProps = {
  catalog: ReturnType<typeof useCatalog>;
  label: string;
};

export function CatalogLoadMore({ catalog, label }: CatalogLoadMoreProps) {
  if (!catalog.hasNextPage && !catalog.isFetchNextPageError) return null;

  return (
    <div className="flex flex-col items-center gap-2 pt-4">
      {catalog.isFetchNextPageError && (
        <p role="alert" className="text-sm text-destructive">
          Impossible de charger la suite.
        </p>
      )}
      <Button
        variant="outline"
        disabled={catalog.isFetching || catalog.isSearching}
        aria-label={`${catalog.isFetchNextPageError ? "Réessayer" : "Charger plus"} : ${label}`}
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
          ? "Chargement..."
          : catalog.isFetchNextPageError
            ? "Réessayer"
            : "Charger plus"}
      </Button>
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {catalog.items.length.toLocaleString("fr-FR")} sur{" "}
        {catalog.total.toLocaleString("fr-FR")}
      </p>
    </div>
  );
}

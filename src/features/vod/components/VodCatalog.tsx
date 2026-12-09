import {
    CategorySidebar,
} from "@/components/common/CategorySidebar";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import type {
    useVodCatalog,
} from "../hooks/useVodCatalog";

import { VodLayout } from "./VodLayout";
import { VodToolbar } from "./VodToolbar";
import { VodGrid } from "./VodGrid";
import { VodSortSelect } from "./VodSortSelect";
import { useHistoryMutation } from "@/features/history";

interface VodCatalogProps {
    catalog: ReturnType<typeof useVodCatalog>;

    onSelectItem?: (
        item: CatalogItem,
    ) => void;
}

const numberFormatter =
    new Intl.NumberFormat("fr-FR");

export function VodCatalog({
    catalog,
    onSelectItem,
}: VodCatalogProps) {
    const history = useHistoryMutation();

    function clearHistory() {
        if (catalog.selectedSpecialCategory !== "recent") {
            return;
        }

        if (window.confirm("Effacer l’historique de lecture de cette playlist ? La progression sera également supprimée.")) {
            history.clearType(catalog.mediaType);
        }
    }

    function clearAllHistory() {
        if (catalog.selectedSpecialCategory !== "recent") {
            return;
        }

        if (window.confirm("Effacer tout l’historique de cette playlist ? Les progressions seront également supprimées.")) {
            history.clearAll();
        }
    }

    function handleSelectItem(
        item: CatalogItem,
    ) {
        catalog.selectItem(item);

        onSelectItem?.(item);
    }

    const loading =
        catalog.itemsLoading ||
        catalog.isSearching;

    const loadedCount =
        catalog.items.length;

    const total =
        catalog.total;

    const itemLabel =
        total > 1
            ? catalog.config.pluralLabel
            : catalog.config.singularLabel;

    return (
        <VodLayout
            sidebar={
                <CategorySidebar
                    categories={catalog.categories}
                    selectedCategoryId={
                        catalog.selectedCategoryId
                    }
                    onSelect={catalog.selectCategory}
                    specialCategories={catalog.specialCategories}
                    selectedSpecialCategory={catalog.selectedSpecialCategory === "none" ? null : catalog.selectedSpecialCategory}
                    onSelectSpecialCategory={catalog.selectSpecialCategory}
                    total={catalog.total}
                    isLoading={catalog.categoriesLoading}
                    error={catalog.categoriesError}
                    onRetry={() => {
                        void catalog.retryCategories();
                    }}
                    allLabel={catalog.config.allLabel}
                    onClearHistory={clearHistory}
                    clearHistoryDisabled={history.isPending}
                    onClearAllHistory={clearAllHistory}
                />
            }
            toolbar={
                <VodToolbar
                    title={catalog.title}
                    total={catalog.total}
                    loading={loading}
                    actions={
                        <VodSortSelect
                            value={catalog.sort}
                            onChange={catalog.changeSort}
                        />
                    }
                />
            }
            footer={
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span>
                        {catalog.config.title}
                    </span>

                    <span className="tabular-nums">
                        {numberFormatter.format(loadedCount)}
                        {" / "}
                        {numberFormatter.format(total)}
                        {" "}
                        {itemLabel}
                    </span>
                </div>
            }
        >
            <VodGrid
                key={catalog.gridKey}
                items={catalog.items}
                selectedItemId={catalog.selectedItemId}
                isLoading={loading}
                isFetchingNextPage={
                    catalog.isFetchingNextPage
                }
                hasNextPage={
                    catalog.hasNextPage &&
                    !catalog.isSearching
                }
                error={
                    catalog.itemsError?.message ?? null
                }
                emptyTitle={
                    catalog.config.emptyTitle
                }
                emptyDescription={
                    catalog.config.emptyDescription
                }
                onSelect={handleSelectItem}
                mediaType={catalog.mediaType}
                showHistoryAction={catalog.selectedSpecialCategory === "recent"}
                loadMore={catalog.loadMore}
                onRetry={catalog.retryItems}
            />
        </VodLayout>
    );
}

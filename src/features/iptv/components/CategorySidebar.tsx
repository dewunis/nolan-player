import { useMemo, useState } from "react";

import {
    LayoutGrid,
    Search,
    FolderOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { Icon } from "@/components/common/Icon";
import { VirtualList } from "@/components/common/VirtualList";

import { cn } from "@/lib/utils";

import type {
    CatalogCategory,
} from "@/core/iptv/catalog.types";

type CategorySidebarProps = {
    categories: CatalogCategory[];
    selectedCategoryId: string | null;
    onSelect: (categoryId: string | null) => void;

    isLoading?: boolean;
    error?: Error | null;
    onRetry?: () => void;

    allLabel?: string;
};

function CategorySidebar({
    categories,
    selectedCategoryId,
    onSelect,

    isLoading = false,
    error,
    onRetry,

    allLabel = "Tous les contenus",
}: CategorySidebarProps) {
    const [search, setSearch] = useState("");

    const filteredCategories = useMemo(() => {
        const normalizedSearch =
            search.trim().toLocaleLowerCase();

        return categories.filter((category) =>
            category.name
                .toLocaleLowerCase()
                .includes(normalizedSearch)
        );
    }, [categories, search]);

    return (
        <aside className="
            flex h-full min-h-0 min-w-0 flex-col
            border-r bg-sidebar text-sidebar-foreground
        ">
            <div className="shrink-0 space-y-4 p-4">
                <h2 className="text-lg font-semibold">
                    Catégories
                </h2>

                <div className="relative">
                    <Icon
                        icon={Search}
                        className="
                            pointer-events-none absolute
                            left-3 top-1/2 size-4
                            -translate-y-1/2
                            text-muted-foreground
                        "
                    />

                    <Input
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Rechercher..."
                        aria-label="Rechercher une catégorie"
                        className="h-10 pl-9"
                    />
                </div>

                <Button
                    variant="ghost"
                    aria-pressed={selectedCategoryId === null}
                    onClick={() => onSelect(null)}
                    className={cn(
                        "h-11 w-full justify-start gap-3 px-3",

                        selectedCategoryId === null &&
                        "bg-accent text-accent-foreground"
                    )}
                >
                    <Icon
                        icon={LayoutGrid}
                        className="size-4 shrink-0"
                    />

                    <span className="truncate">
                        {allLabel}
                    </span>
                </Button>
            </div>

            {isLoading ? (
                <div className="
                    min-h-0 flex-1
                    space-y-1 overflow-hidden px-4
                ">
                    {Array.from({ length: 10 }).map(
                        (_, index) => (
                            <Skeleton
                                key={index}
                                className="h-11 w-full"
                            />
                        )
                    )}
                </div>
            ) : error ? (
                <div className="flex-1 space-y-3 p-4">
                    <p
                        role="alert"
                        className="text-sm text-destructive"
                    >
                        {error.message}
                    </p>

                    <Button
                        variant="outline"
                        onClick={onRetry}
                    >
                        Réessayer
                    </Button>
                </div>
            ) : filteredCategories.length === 0 ? (
                <div className="
                    flex-1 px-3 py-6 text-center
                    text-sm text-muted-foreground
                ">
                    Aucune catégorie trouvée.
                </div>
            ) : (
                <VirtualList
                    key={search}
                    items={filteredCategories}
                    itemHeight={48}
                    overscan={8}

                    getItemKey={(category) =>
                        category.categoryId
                    }

                    renderItem={(category) => (
                        <div className="h-full px-4 pb-1">
                            <Button
                                variant="ghost"
                                aria-pressed={
                                    selectedCategoryId ===
                                    category.categoryId
                                }
                                onClick={() =>
                                    onSelect(category.categoryId)
                                }
                                title={category.name}
                                className={cn(
                                    "h-11 w-full justify-start",
                                    "gap-3 px-3 text-left",

                                    selectedCategoryId ===
                                    category.categoryId &&
                                    "bg-accent text-accent-foreground"
                                )}
                            >
                                <Icon
                                    icon={FolderOpen}
                                    className="size-4 shrink-0"
                                />

                                <span className="min-w-0 truncate">
                                    {category.name}
                                </span>
                            </Button>
                        </div>
                    )}
                />
            )}

            <div className="
                shrink-0 border-t p-4
                text-xs text-muted-foreground
            ">
                {categories.length.toLocaleString("fr-FR")} catégories
            </div>
        </aside>
    );
}

export { CategorySidebar };
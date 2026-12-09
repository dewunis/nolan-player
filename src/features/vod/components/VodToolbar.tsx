import type { ReactNode } from "react";

interface VodToolbarProps {
    title: string;
    total: number;
    loading?: boolean;
    actions?: ReactNode;
}

const numberFormatter = new Intl.NumberFormat("fr-FR");

export function VodToolbar({
    title,
    total,
    loading = false,
    actions,
}: VodToolbarProps) {
    return (
        <div className="flex w-full min-w-0 items-center justify-between gap-4">
            <div className="min-w-0">
                <h1
                    title={title}
                    className="truncate text-lg font-semibold tracking-tight"
                >
                    {title}
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                    {loading
                        ? "Chargement..."
                        : `${numberFormatter.format(total)} ${total > 1 ? "résultats" : "résultat"
                        }`}
                </p>
            </div>

            {actions && (
                <div className="flex shrink-0 items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}
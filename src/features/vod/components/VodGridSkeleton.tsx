import { VodPosterSkeleton } from "./VodPosterSkeleton";

import {
    VOD_GRID_DEFAULT_COLUMNS,
    VOD_GRID_GAP,
    VOD_GRID_PADDING,
} from "../constants/grid";

interface VodGridSkeletonProps {
    columns?: number;
    rows?: number;
}

export function VodGridSkeleton({
    columns = VOD_GRID_DEFAULT_COLUMNS,
    rows = 3,
}: VodGridSkeletonProps) {
    const count = columns * rows;

    return (
        <div
            className="grid w-full"
            aria-busy="true"
            aria-label="Chargement du catalogue"
            style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gap: VOD_GRID_GAP,
                padding: VOD_GRID_PADDING,
            }}
        >
            {Array.from({ length: count }, (_, index) => (
                <VodPosterSkeleton key={index} />
            ))}
        </div>
    );
}
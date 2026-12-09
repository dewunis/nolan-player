import { Skeleton } from "@/components/ui/skeleton";

export function VodPosterSkeleton() {
    return (
        <div className="flex min-w-0 flex-col gap-2">
            <Skeleton className="aspect-[2/3] w-full rounded-xl" />

            <div className="flex min-h-10 flex-col gap-2 px-0.5">
                <Skeleton className="h-3.5 w-full" />

                <Skeleton className="h-3.5 w-2/3" />
            </div>
        </div>
    );
}
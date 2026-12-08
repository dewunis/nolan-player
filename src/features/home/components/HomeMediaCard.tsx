import { Card } from "@/components/ui/card";
import { Link } from "react-router";
import { Skeleton } from "@/components/ui/skeleton";

type HomeMediaCardProps = {
    title: string;
    description: string;
    image: string;
    to: string;
    isLoading?: boolean;
};

function HomeMediaCard({
    title,
    description,
    image,
    to,
    isLoading,
}: HomeMediaCardProps) {
    return (
        <Link
            to={to}
            className="group block h-full rounded-xl outline-none"
        >
            <Card
                className="
                    flex h-full w-full flex-col
                    justify-center gap-4 p-8
                    cursor-pointer
                    transition-colors duration-200
                    group-hover:border-primary
                    group-hover:bg-primary
                    group-hover:text-primary-foreground
                    group-focus-visible:ring-2
                    group-focus-visible:ring-ring
                "
            >
                <img
                    src={image}
                    alt=""
                    className="size-[clamp(80px,12vh,144px)] object-contain"
                    draggable={false}
                />

                <div className="space-y-2">
                    <h2 className="text-[clamp(1.25rem,2.5vh,1.875rem)] font-semibold">
                        {title}
                    </h2>

                    {isLoading ? (
                        <Skeleton className="h-5 w-28" />
                    ) : (
                        <p className="text-sm text-muted-foreground group-hover:text-primary-foreground/70">
                            {description}
                        </p>
                    )}
                </div>
            </Card>
        </Link>
    );
}

export { HomeMediaCard };
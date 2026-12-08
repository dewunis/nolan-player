import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

type IconProps = Omit<LucideProps, "size"> & {
    icon: LucideIcon;
};

export function Icon({
    icon: Component,
    strokeWidth = 2,
    className,
    ...props
}: IconProps) {
    return (
        <Component
            strokeWidth={strokeWidth}
            className={cn("size-4 shrink-0", className)}
            {...props}
        />
    );
}
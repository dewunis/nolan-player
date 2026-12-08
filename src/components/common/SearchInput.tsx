import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { Icon } from "@/components/common/Icon";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchInputProps = Omit<ComponentProps<typeof Input>, "type"> & {
    containerClassName?: string;
    iconClassName?: string;
};

function SearchInput({
    className,
    containerClassName,
    iconClassName,
    placeholder = "Rechercher...",
    ...props
}: SearchInputProps) {
    return (
        <div className={cn("relative w-full", containerClassName)}>
            <Icon
                icon={Search}
                className={cn(
                    "pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground",
                    iconClassName
                )}
            />

            <Input
                {...props}
                type="search"
                placeholder={placeholder}
                aria-label={props["aria-label"] ?? placeholder}
                className={cn("h-10 bg-card pl-10", className)}
            />
        </div>
    );
}

export { SearchInput };
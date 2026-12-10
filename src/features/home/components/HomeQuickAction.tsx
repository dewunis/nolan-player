import { Icon } from "@/components/common/Icon";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";

type HomeQuickActionProps = {
    icon: LucideIcon;
    title: string;
    to: string;
};

function HomeQuickAction({
    icon,
    title,
    to,
}: HomeQuickActionProps) {
    return (
        <Link
            to={to}
            className="
                flex h-full min-h-14 items-center gap-4
                rounded-lg border bg-card px-5
                text-card-foreground
                transition-colors duration-200
                hover:border-primary hover:bg-accent
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-ring
            "
        >
            <Icon
                className="size-7 text-primary"
                icon={icon}
            />

            <span className="text-base font-semibold">
                {title}
            </span>
        </Link>
    );
}

export { HomeQuickAction };

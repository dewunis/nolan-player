import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/common/Icon";
import { cn } from "@/lib/utils";

type BackButtonProps = {
    label?: string;
    to?: string;
    className?: string;
};

function BackButton({
    label = "Retour",
    to,
    className,
}: BackButtonProps) {
    const navigate = useNavigate();

    function handleBack() {
        if (to) {
            navigate(to);
        } else {
            navigate(-1);
        }
    }

    return (
        <Button
            variant="ghost"
            onClick={handleBack}
            className={cn(
                "h-auto gap-3 px-2 py-2 hover:bg-transparent",
                className
            )}
        >
            <Icon
                icon={ArrowLeft}
                className="size-6"
            />

            <span className="text-lg font-medium">
                {label}
            </span>
        </Button>
    );
}

export { BackButton };
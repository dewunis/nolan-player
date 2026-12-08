import { Plus } from "lucide-react";
import { Icon } from "@/components/common/Icon";

type AddPlaylistCardProps = {
    onClick: () => void;
};

function AddPlaylistCard({
    onClick,
}: AddPlaylistCardProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="
                group flex h-44 w-full flex-col
                items-center justify-center gap-4
                rounded-xl border border-dashed
                bg-card p-6
                transition-colors
                hover:border-primary
                hover:bg-accent
                focus-visible:ring-2
                focus-visible:ring-ring
            "
        >
            <div className="
                flex size-12 items-center justify-center
                rounded-full bg-secondary
                transition-colors
                group-hover:bg-primary
                group-hover:text-primary-foreground
            ">
                <Icon
                    icon={Plus}
                    className="size-7"
                />
            </div>

            <span className="font-medium">
                Ajouter une liste de lecture
            </span>
        </button>
    );
}

export { AddPlaylistCard };
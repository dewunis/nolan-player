import { Tv } from "lucide-react";

import {
    Avatar,
    AvatarImage,
    AvatarFallback,
} from "@/components/ui/avatar";

import { Icon } from "@/components/common/Icon";
import { cn } from "@/lib/utils";

type ChannelLogoProps = {
    name: string;
    image: string | null;
    className?: string;
};

function ChannelLogo({
    name,
    image,
    className,
}: ChannelLogoProps) {
    return (
        <Avatar
            className={cn(
                "size-12 shrink-0 rounded-lg bg-muted",
                className
            )}
        >
            {image && (
                <AvatarImage
                    className="rounded-lg object-contain p-1"
                    src={image}
                    alt={name}
                />
            )}

            <AvatarFallback className="rounded-lg">
                <Icon
                    className="size-5 text-muted-foreground"
                    icon={Tv}
                />
            </AvatarFallback>
        </Avatar>
    );
}

export { ChannelLogo };
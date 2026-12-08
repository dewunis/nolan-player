import { Clapperboard } from "lucide-react";

import { Icon } from "@/components/common/Icon";

function Series() {
    return (
        <div className="
            flex h-full flex-col items-center
            justify-center gap-4
        ">
            <div className="
                flex size-20 items-center
                justify-center rounded-2xl
                bg-primary/10
            ">
                <Icon
                    icon={Clapperboard}
                    className="size-10 text-primary"
                />
            </div>

            <div className="space-y-2 text-center">
                <h1 className="text-2xl font-semibold">
                    Séries
                </h1>

                <p className="text-sm text-muted-foreground">
                    Retrouvez toutes vos séries préférées.
                </p>
            </div>
        </div>
    );
}

export { Series };
import type { PropsWithChildren } from "react";

import {
    useNativePlayerInteractions,
} from "@/features/player/hooks/useNativePlayerInteractions";

export function PlayerInteractionProvider({
    children,
}: PropsWithChildren) {
    useNativePlayerInteractions();

    return <>{children}</>;
}
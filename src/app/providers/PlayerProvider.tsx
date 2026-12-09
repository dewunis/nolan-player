import {
    useEffect,
    type ReactNode,
} from "react";

import {
    playerRepository,
} from "@/infra/player/tauri-player.repository";

import {
    usePlayerStore,
} from "@/features/player/stores/usePlayerStore";

interface PlayerProviderProps {
    children: ReactNode;
}

export function PlayerProvider({
    children,
}: PlayerProviderProps) {
    useEffect(() => {
        let disposed = false;

        let unsubscribe:
            | (() => void)
            | undefined;

        const store = usePlayerStore.getState();

        async function connect() {
            try {
                const cleanup =
                    await playerRepository.subscribe(
                        (snapshot) => {
                            if (!disposed) {
                                store.setSnapshot(snapshot);
                            }
                        }
                    );

                if (disposed) {
                    cleanup();
                    return;
                }

                unsubscribe = cleanup;

                const snapshot =
                    await playerRepository.getSnapshot();

                if (disposed) {
                    return;
                }

                store.setSnapshot(snapshot);
                store.setConnected(true);
            } catch (error) {
                unsubscribe?.();
                unsubscribe = undefined;

                if (disposed) {
                    return;
                }

                store.setConnected(false);

                store.setCommandError(
                    error instanceof Error
                        ? error.message
                        : "Impossible de connecter le lecteur."
                );
            }
        }

        void connect();

        return () => {
            disposed = true;

            unsubscribe?.();

            store.setConnected(false);
        };
    }, []);

    return <>{children}</>;
}
import { useEffect, type ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

interface AppWindowProviderProps {
    children: ReactNode;
}

export function AppWindowProvider({
    children,
}: AppWindowProviderProps) {
    useEffect(() => {
        async function showWindow() {
            try {
                const appWindow = getCurrentWindow();

                await appWindow.show();
            } catch (error) {
                console.error(
                    "[AppWindow] Failed to show window:",
                    error
                );
            }
        }

        void showWindow();
    }, []);

    return <>{children}</>;
}
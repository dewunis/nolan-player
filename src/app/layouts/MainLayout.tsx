import { Outlet } from "react-router";
import { useFullscreen } from "@/features/player/hooks/useFullscreen";
import { MainHeader } from "./components/MainHeader";

export function MainLayout() {
    const { isFullscreen } = useFullscreen();

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
            {!isFullscreen && <MainHeader />}

            <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
                <Outlet />
            </main>
        </div>
    );
}

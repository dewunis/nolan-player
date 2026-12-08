import { Outlet } from "react-router";
import { MainHeader } from "./components/MainHeader";

function MainLayout() {
    return (
        <div className="
            flex h-dvh w-full flex-col
            overflow-hidden bg-background
            text-foreground
        ">
            <MainHeader />

            <main className="
                min-h-0 min-w-0
                flex-1 overflow-hidden
            ">
                <Outlet />
            </main>
        </div>
    );
}

export { MainLayout };
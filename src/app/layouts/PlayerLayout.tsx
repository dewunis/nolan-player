import { Outlet } from "react-router";

const PlayerLayout = () => {
    return (
        <div className="flex h-screen">
            <main className="flex-1 overflow-auto p-6">
                <Outlet />
            </main>
        </div>
    );
}

export { PlayerLayout }
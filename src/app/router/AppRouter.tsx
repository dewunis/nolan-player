import {
    Routes,
    Route,
    Navigate,
} from "react-router";

import { GuestLayout } from "@/app/layouts/GuestLayout";
import { MainLayout } from "@/app/layouts/MainLayout";

import { Home } from "@/screens/Home";
import { Playlists } from "@/screens/Playlists";
import { LiveTV } from "@/screens/LiveTV";
import { Movies } from "@/screens/Movies";
import { Series } from "@/screens/Series";
import { Favorites } from "@/screens/Favorites";
import { Settings } from "@/screens/Settings";
import { Search } from "@/screens/Search";

function AppRouter() {
    return (
        <Routes>
            {/* Guest Layout */}
            <Route element={<GuestLayout />}>
                <Route index element={<Home />} />

                <Route
                    path="playlists"
                    element={<Playlists />}
                />

                <Route path="settings" element={<Settings />} />
            </Route>

            {/* Main Layout */}
            <Route element={<MainLayout />}>
                <Route
                    path="live"
                    element={<LiveTV />}
                />

                <Route
                    path="movies"
                    element={<Movies />}
                />

                <Route
                    path="series"
                    element={<Series />}
                />

                <Route path="favorites" element={<Favorites />} />

                <Route path="search" element={<Search />} />
            </Route>

            {/* Fallback */}
            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />
        </Routes>
    );
}

export { AppRouter };

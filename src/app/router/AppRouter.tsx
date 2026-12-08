import { Routes, Route } from "react-router";

import { NotFound } from "@/screens/NotFound";
import { Home } from "@/screens/Home";
import { Playlists } from "@/screens/Playlists";

import { MainLayout } from "@/app/layouts/MainLayout";
import { GuesLayout } from "@/app/layouts/GuesLayout";

export default function AppRouter() {
    return (
        <Routes>
            <Route element={<GuesLayout />}>
                <Route index element={<Home />} />
                <Route path="playlists" element={<Playlists />} />
            </Route>

            <Route element={<MainLayout />}>
                <Route />
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
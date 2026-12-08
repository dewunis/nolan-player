import { Home } from "@/screens/Home";
import { Routes, Route } from "react-router";

import { MainLayout } from "@/app/layouts/MainLayout";
import { NotFound } from "@/screens/NotFound";
import { GuesLayout } from "@/app/layouts/GuesLayout";

export default function AppRouter() {
    return (
        <Routes>
            <Route element={<GuesLayout />}>
                <Route index element={<Home />} />
            </Route>

            <Route element={<MainLayout />}>
                <Route />
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
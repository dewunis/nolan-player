import {
    useLocation,
    useNavigate,
} from "react-router";

import {
    Tv,
    Film,
    Clapperboard,
} from "lucide-react";

import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import { Icon } from "@/components/common/Icon";

const navigationItems = [
    {
        label: "Live TV",
        path: "/live",
        icon: Tv,
    },
    {
        label: "Films",
        path: "/movies",
        icon: Film,
    },
    {
        label: "Séries",
        path: "/series",
        icon: Clapperboard,
    },
];

function MainNavigation() {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const activePath =
        navigationItems.find(
            (item) =>
                pathname === item.path ||
                pathname.startsWith(`${item.path}/`)
        )?.path ?? null;

    return (
        <Tabs
            value={activePath}
            onValueChange={(value) => {
                if (typeof value === "string") {
                    navigate(value);
                }
            }}
            className="shrink-0"
        >
            <TabsList className="
                group-data-horizontal/tabs:h-10
                gap-1 p-1
            ">
                {navigationItems.map((item) => (
                    <TabsTrigger
                        key={item.path}
                        value={item.path}
                        className="
                            h-full min-w-28
                            gap-2 px-4
                        "
                    >
                        <Icon
                            icon={item.icon}
                            className="size-4"
                        />

                        {item.label}
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    );
}

export { MainNavigation };

import { useSearchParams } from "react-router";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Icon } from "@/components/common/Icon";
import { BackButton } from "@/components/common/BackButton";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";

import { MainNavigation } from "./MainNavigation";

function MainHeader() {
    const [searchParams, setSearchParams] =
        useSearchParams();

    const search = searchParams.get("q") ?? "";

    function handleSearch(value: string) {
        setSearchParams(
            (current) => {
                const next = new URLSearchParams(current);

                if (value.trim()) {
                    next.set("q", value);
                } else {
                    next.delete("q");
                }

                return next;
            },
            { replace: true }
        );
    }

    return (
        <header className="
            flex h-20 shrink-0 items-center
            justify-between gap-6 border-b
            bg-background px-6
        ">
            <div className="flex items-center gap-4">
                <BackButton
                    label="Accueil"
                    to="/"
                />

                <MainNavigation />
            </div>

            <div className="
                flex min-w-0 flex-1
                items-center justify-end gap-3
            ">
                <div className="relative w-full max-w-xs">
                    <Icon
                        icon={Search}
                        className="
                            pointer-events-none absolute
                            left-3 top-1/2 size-4
                            -translate-y-1/2
                            text-muted-foreground
                        "
                    />

                    <Input
                        value={search}
                        onChange={(event) =>
                            handleSearch(event.target.value)
                        }
                        placeholder="Rechercher..."
                        aria-label="Rechercher dans le catalogue"
                        className="h-11 pl-10 pr-10"
                    />

                    {search && (
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleSearch("")}
                            aria-label="Effacer la recherche"
                            className="
                                absolute right-1 top-1/2
                                size-8 -translate-y-1/2
                            "
                        >
                            <Icon
                                icon={X}
                                className="size-4"
                            />
                        </Button>
                    )}
                </div>

                <ThemeToggleButton />
            </div>
        </header>
    );
}

export { MainHeader };
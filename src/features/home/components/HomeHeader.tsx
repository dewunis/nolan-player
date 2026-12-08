import { Clock } from "@/components/common/Clock";
import { Logo } from "@/components/common/Logo";
import { SearchInput } from "@/components/common/SearchInput";
import { Separator } from "@base-ui/react/separator";
import { HomeHeaderActions } from "./HomeHeaderActions";

type HomeHeaderProps = {
    onRefresh: () => void;
    isRefreshing?: boolean;
    canRefresh?: boolean;
};

function HomeHeader({
    onRefresh,
    isRefreshing,
    canRefresh,
}: HomeHeaderProps) {
    return (
        <header className="flex items-center justify-between gap-6">
            <div className="flex shrink-0 items-center gap-x-6">
                <Logo />

                <Separator
                    className="h-10 w-px bg-border"
                    orientation="vertical"
                />

                <Clock />
            </div>

            <div className="flex items-center gap-x-4">
                <SearchInput containerClassName="w-64" />
                <HomeHeaderActions
                    isRefreshing={isRefreshing}
                    onRefresh={onRefresh}
                    canRefresh={canRefresh}
                />
            </div>
        </header>
    );
}

export { HomeHeader };
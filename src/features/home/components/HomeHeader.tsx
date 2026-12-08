import { Clock } from "@/components/common/Clock";
import { Separator } from "@base-ui/react/separator";
import { HomeHeaderActions } from "./HomeHeaderActions";

export function HomeHeader() {
    return (
        <header className="flex items-center justify-between">
            <div className="flex items-center gap-x-6">
                <div>Logo</div>

                <Separator
                    className="h-10 w-px bg-border"
                    orientation="vertical"
                />

                <Clock />
            </div>

            <HomeHeaderActions />
        </header>
    );
}
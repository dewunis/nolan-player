import { HomeMediaCard } from "./HomeMediaCard";
import { HomeQuickActions } from "./HomeQuickActions";

import { HOME_MEDIA_ITEMS } from "../constants/home-navigation";

import type { IptvStatistics } from "@/core/iptv/types";

type HomeContentProps = {
    statistics?: IptvStatistics;
    isLoading: boolean;
};

function HomeContent({
    statistics,
    isLoading,
}: HomeContentProps) {
    return (
        <section className="
            grid w-full grid-cols-4
            items-stretch gap-4
            h-[clamp(280px,45vh,520px)]
        ">
            {HOME_MEDIA_ITEMS.map((item) => {
                const count =
                    statistics?.[item.statisticsKey];

                const description =
                    count === undefined
                        ? "—"
                        : `${count.toLocaleString("fr-FR")} ${count === 1
                            ? item.singular
                            : item.plural
                        }`;

                return (
                    <HomeMediaCard
                        key={item.id}
                        title={item.title}
                        description={description}
                        image={item.image}
                        to={item.to}
                        isLoading={isLoading}
                    />
                );
            })}

            <HomeQuickActions />
        </section>
    );
}

export { HomeContent };
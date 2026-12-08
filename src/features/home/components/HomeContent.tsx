import { HomeMediaCard } from "./HomeMediaCard";
import { HomeQuickActions } from "./HomeQuickActions";
import { HOME_MEDIA_ITEMS } from "../constants/home-navigation";

function HomeContent() {
    return (
        <section className="
            grid w-full grid-cols-4
            items-stretch gap-4
            h-[clamp(280px,45vh,520px)]
        ">
            {HOME_MEDIA_ITEMS.map((item) => (
                <HomeMediaCard
                    key={item.id}
                    title={item.title}
                    description={item.description}
                    image={item.image}
                    to={item.to}
                />
            ))}

            <HomeQuickActions />
        </section>
    );
}

export { HomeContent };
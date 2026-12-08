import {
    HomeHeader,
    HomeContent,
    HomeFooter,
} from "@/features/home";

const Home = () => {
    return (
        <div className="flex h-full flex-col justify-between gap-8">
            <HomeHeader />

            <HomeContent />

            <HomeFooter
                playlistName="Demo"
                expiresAt="Unlimited"
                version="0.1.0"
            />
        </div>
    );
};

export { Home };
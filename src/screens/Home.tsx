import { HomeHeader } from "@/features/home";

const Home = () => {
    return <>
        <div className="flex flex-col justify-between h-full">
            <HomeHeader />
            <div className="grid grid-cols-4">
                <div></div>
                <div></div>
                <div></div>
                <div></div>
            </div>
            <div>Hello</div>
        </div>
    </>;
}

export { Home }

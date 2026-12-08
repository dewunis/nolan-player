import { HomeQuickAction } from "./HomeQuickAction";
import { HOME_QUICK_ACTIONS } from "../constants/home-navigation";

function HomeQuickActions() {
    return (
        <nav className="grid h-full grid-rows-4 gap-3">
            {HOME_QUICK_ACTIONS.map((action) => (
                <HomeQuickAction
                    key={action.id}
                    title={action.title}
                    icon={action.icon}
                    to={action.to}
                />
            ))}
        </nav>
    );
}

export { HomeQuickActions };
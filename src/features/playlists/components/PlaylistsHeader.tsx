import { BackButton } from "@/components/common/BackButton";

function PlaylistsHeader() {
    return (
        <header className="flex items-center justify-between">
            <BackButton
                label="Listes de lecture"
                to="/"
            />
        </header>
    );
}

export { PlaylistsHeader };
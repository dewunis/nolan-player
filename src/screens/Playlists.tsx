import {
    PlaylistsHeader,
    PlaylistsContent,
} from "@/features/playlists";

function Playlists() {
    return (
        <div className="flex h-full min-h-0 flex-col gap-8">
            <PlaylistsHeader />
            <PlaylistsContent />
        </div>
    );
}

export { Playlists };
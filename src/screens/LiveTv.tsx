import { usePlaylistStore } from "@/features/playlists";
import { LiveTVContent } from "@/features/live-tv";

import { Button } from "@/components/ui/button";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
    EmptyContent,
} from "@/components/ui/empty";

import { ListVideo } from "lucide-react";
import { Icon } from "@/components/common/Icon";
import { useNavigate } from "react-router";

function LiveTV() {
    const navigate = useNavigate();

    const playlistId = usePlaylistStore(
        (state) => state.activePlaylistId
    );

    if (!playlistId) {
        return (
            <div className="
                flex h-full items-center
                justify-center
            ">
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <Icon icon={ListVideo} />
                        </EmptyMedia>

                        <EmptyTitle>
                            Aucune playlist active
                        </EmptyTitle>

                        <EmptyDescription>
                            Sélectionnez une liste de lecture
                            pour accéder à vos chaînes.
                        </EmptyDescription>
                    </EmptyHeader>

                    <EmptyContent>
                        <Button
                            onClick={() => navigate("/playlists")}
                        >
                            Gérer mes playlists
                        </Button>
                    </EmptyContent>
                </Empty>
            </div>
        );
    }

    return <LiveTVContent key={playlistId} />;
}

export { LiveTV };
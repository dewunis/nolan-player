import { useState } from "react";
import { useNavigate } from "react-router";

import { PlaylistCard } from "./PlaylistCard";
import { AddPlaylistCard } from "./AddPlaylistCard";
import { AddPlaylistDialog } from "./AddPlaylistDialog";
import { DeletePlaylistDialog } from "./DeletePlaylistDialog";

import { usePlaylistStore } from "../stores/usePlaylistStore";

function PlaylistsContent() {
    const navigate = useNavigate();
    const playlists = usePlaylistStore(
        (state) => state.playlists
    );

    const activePlaylistId = usePlaylistStore(
        (state) => state.activePlaylistId
    );

    const setActivePlaylist = usePlaylistStore(
        (state) => state.setActivePlaylist
    );

    const removePlaylist = usePlaylistStore(
        (state) => state.removePlaylist
    );

    const [addDialogOpen, setAddDialogOpen] = useState(false);

    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const deletingPlaylist =
        playlists.find(
            (playlist) => playlist.id === deletingId
        ) ?? null;

    function handleOpenDelete(id: string) {
        setDeleteError("");
        setDeletingId(id);
    }

    function handleDeleteOpenChange(open: boolean) {
        if (isDeleting) return;

        if (!open) {
            setDeletingId(null);
            setDeleteError("");
        }
    }

    async function handleDelete() {
        if (!deletingId || isDeleting) return;

        setIsDeleting(true);
        setDeleteError("");

        try {
            await removePlaylist(deletingId);

            setDeletingId(null);
        } catch {
            setDeleteError(
                "Impossible de supprimer la liste de lecture. Veuillez réessayer."
            );
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <section className="min-h-0 flex-1 overflow-y-auto">
            <div className="
                grid grid-cols-2 gap-4
                lg:grid-cols-3
                2xl:grid-cols-4
                auto-rows-min p-1
            ">
                {playlists.map((playlist) => (
                    <PlaylistCard
                        key={playlist.id}
                        playlist={playlist}
                        isActive={playlist.id === activePlaylistId}
                        onSelect={() => {
                            setActivePlaylist(playlist.id);
                            navigate("/");
                        }}
                        onDelete={() =>
                            handleOpenDelete(playlist.id)
                        }
                    />
                ))}

                <AddPlaylistCard
                    onClick={() => setAddDialogOpen(true)}
                />
            </div>

            <AddPlaylistDialog
                open={addDialogOpen}
                onOpenChange={setAddDialogOpen}
            />

            <DeletePlaylistDialog
                playlist={deletingPlaylist}
                isDeleting={isDeleting}
                error={deleteError}
                onOpenChange={handleDeleteOpenChange}
                onConfirm={handleDelete}
            />
        </section>
    );
}

export { PlaylistsContent };

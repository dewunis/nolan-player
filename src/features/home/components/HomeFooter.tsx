type HomeFooterProps = {
    playlistName: string;
    expiresAt: string;
    version: string;
};

function HomeFooter({
    playlistName,
    expiresAt,
    version,
}: HomeFooterProps) {
    return (
        <footer
            className="flex w-full items-end justify-between text-sm text-muted-foreground"
        >
            <div className="space-y-1">
                <p>
                    Liste de lecture actuelle :{" "}
                    <span className="font-medium text-foreground">
                        {playlistName}
                    </span>
                </p>

                <p>
                    Expiration de la liste de lecture :{" "}
                    <span className="font-medium text-foreground">
                        {expiresAt}
                    </span>
                </p>
            </div>

            <span>Version : {version}</span>
        </footer>
    );
}

export { HomeFooter };
import {
    Tv,
    MonitorPlay,
    CalendarDays,
    History,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

import {
    Empty,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    EmptyDescription,
} from "@/components/ui/empty";

import { Icon } from "@/components/common/Icon";

import type {
    CatalogItem,
} from "@/core/iptv/catalog.types";

import { ChannelLogo } from "./ChannelLogo";

type ChannelPreviewProps = {
    channel: CatalogItem | null;
};

function ChannelPreview({
    channel,
}: ChannelPreviewProps) {
    if (!channel) {
        return (
            <div className="
                flex h-full items-center
                justify-center p-6
            ">
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon">
                            <Icon className="size-6" icon={MonitorPlay} />
                        </EmptyMedia>

                        <EmptyTitle>
                            Sélectionnez une chaîne
                        </EmptyTitle>

                        <EmptyDescription>
                            Choisissez une chaîne dans la liste.
                            pour afficher ses informations.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            </div>
        );
    }

    return (
        <ScrollArea className="h-full">
            <div className="space-y-6 p-6">
                <div className="
                    flex aspect-video w-full flex-col
                    items-center justify-center
                    gap-4 overflow-hidden
                    rounded-xl bg-black
                    text-white
                ">
                    <Icon
                        icon={MonitorPlay}
                        className="size-14 text-white/40"
                    />

                    <p className="text-sm text-white/50">
                        Lecteur vidéo à venir
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <ChannelLogo
                        name={channel.name}
                        image={channel.image}
                        className="size-16"
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                        <h1 className="
                            break-words text-xl font-semibold
                        ">
                            {channel.name}
                        </h1>

                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary">
                                <Icon
                                    icon={Tv}
                                    className="size-3"
                                />

                                Live TV
                            </Badge>

                            {channel.tvArchive && (
                                <Badge variant="outline">
                                    <Icon
                                        icon={History}
                                        className="size-3"
                                    />

                                    Catch-up
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>

                <Separator />

                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Icon
                            icon={CalendarDays}
                            className="size-5 text-muted-foreground"
                        />

                        <h2 className="font-semibold">
                            Guide des programmes
                        </h2>
                    </div>

                    <div className="
                        rounded-xl border bg-muted/30
                        p-6 text-center
                    ">
                        <p className="text-sm text-muted-foreground">
                            Le guide des programmes sera
                            disponible après l'intégration EPG.
                        </p>
                    </div>
                </section>

                {channel.tvArchive && (
                    <section className="
                        space-y-2 rounded-xl border
                        bg-muted/30 p-4
                    ">
                        <div className="flex items-center gap-2">
                            <Icon
                                icon={History}
                                className="size-4"
                            />

                            <h3 className="font-medium">
                                Catch-up disponible
                            </h3>
                        </div>

                        {channel.tvArchiveDuration > 0 && (
                            <p className="text-sm text-muted-foreground">
                                Historique annoncé par le fournisseur :
                                {" "}
                                {channel.tvArchiveDuration} jours.
                            </p>
                        )}
                    </section>
                )}
            </div>
        </ScrollArea>
    );
}

export { ChannelPreview };
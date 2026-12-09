import { Layers } from "lucide-react";

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    SeriesSeason,
} from "@/core/iptv/series.types";

interface SeasonSelectProps {
    seasons: SeriesSeason[];

    value: number | null;

    onChange: (seasonNumber: number) => void;

    disabled?: boolean;
}

export function SeasonSelect({
    seasons,
    value,
    onChange,
    disabled = false,
}: SeasonSelectProps) {
    const options = seasons.map((season) => ({
        label: season.title,
        value: String(season.number),
    }));

    function handleValueChange(
        value: unknown,
    ) {
        if (typeof value !== "string") {
            return;
        }

        const season = seasons.find(
            (season) =>
                String(season.number) === value,
        );

        if (season) {
            onChange(season.number);
        }
    }

    if (seasons.length === 0) {
        return null;
    }

    return (
        <Select
            items={options}
            value={
                value === null
                    ? null
                    : String(value)
            }
            onValueChange={handleValueChange}
            disabled={disabled}
        >
            <SelectTrigger
                aria-label="Sélectionner une saison"
                className="h-10 min-w-44 gap-2"
            >
                <Layers className="size-4 shrink-0 text-muted-foreground" />

                <SelectValue placeholder="Sélectionner une saison" />
            </SelectTrigger>

            <SelectContent align="end">
                <SelectGroup>
                    {seasons.map((season) => (
                        <SelectItem
                            key={season.number}
                            value={String(season.number)}
                        >
                            <span className="flex min-w-0 flex-col gap-0.5">
                                <span className="truncate">
                                    {season.title}
                                </span>

                                <span className="text-xs text-muted-foreground">
                                    {season.episodes.length}{" "}
                                    {season.episodes.length > 1
                                        ? "épisodes"
                                        : "épisode"}
                                </span>
                            </span>
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
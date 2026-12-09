import { ArrowDownWideNarrow } from "lucide-react";

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { Icon } from "@/components/common/Icon";

import type { VodSortOrder } from "../types/vod";

import {
    VOD_SORT_OPTIONS,
    isVodSortOrder,
} from "../constants/sort";

interface VodSortSelectProps {
    value: VodSortOrder;
    onChange: (value: VodSortOrder) => void;
    disabled?: boolean;
}

export function VodSortSelect({
    value,
    onChange,
    disabled = false,
}: VodSortSelectProps) {
    function handleValueChange(value: unknown) {
        if (!isVodSortOrder(value)) {
            return;
        }

        onChange(value);
    }

    return (
        <Select
            items={VOD_SORT_OPTIONS}
            value={value}
            onValueChange={handleValueChange}
            disabled={disabled}
        >
            <SelectTrigger
                aria-label="Trier le catalogue"
                className="h-10 min-w-44 gap-2"
            >
                <Icon
                    icon={ArrowDownWideNarrow}
                    className="size-4 shrink-0 text-muted-foreground"
                />

                <SelectValue placeholder="Trier par" />
            </SelectTrigger>

            <SelectContent align="end">
                <SelectGroup>
                    {VOD_SORT_OPTIONS.map((option) => (
                        <SelectItem
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
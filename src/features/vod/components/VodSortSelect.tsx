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

import { VOD_SORT_OPTIONS, isVodSortOrder } from "../constants/sort";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const localizedOptions = VOD_SORT_OPTIONS.map((option) => ({
    ...option,
    label: t(
      option.value === "name-asc"
        ? "extra:sort.nameAsc"
        : option.value === "name-desc"
          ? "extra:sort.nameDesc"
          : option.value === "rating-desc"
            ? "extra:sort.ratingDesc"
            : "extra:sort.idAsc",
    ),
  }));
  function handleValueChange(value: unknown) {
    if (!isVodSortOrder(value)) {
      return;
    }

    onChange(value);
  }

  return (
    <Select
      items={localizedOptions}
      value={value}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={t("content:sortCatalog")}
        className="h-10 min-w-44 gap-2"
      >
        <Icon
          icon={ArrowDownWideNarrow}
          className="size-4 shrink-0 text-muted-foreground"
        />

        <SelectValue placeholder={t("content:sortBy")} />
      </SelectTrigger>

      <SelectContent align="end">
        <SelectGroup>
          {localizedOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

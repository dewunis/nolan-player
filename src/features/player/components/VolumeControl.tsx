import {
    useEffect,
    useState,
} from "react";

import {
    Volume1,
    Volume2,
    VolumeX,
} from "lucide-react";

import { Slider } from "@/components/ui/slider";

import { PlayerControlButton } from "./PlayerControlButton";

interface VolumeControlProps {
    volume: number;
    muted: boolean;
    disabled?: boolean;
    onVolumeChange: (volume: number) => Promise<void>;
    onMuteChange: (muted: boolean) => Promise<void>;
}

export function VolumeControl({
    volume,
    muted,
    disabled = false,
    onVolumeChange,
    onMuteChange,
}: VolumeControlProps) {
    const [localVolume, setLocalVolume] = useState(volume);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (!isEditing) {
            setLocalVolume(volume);
        }
    }, [volume, isEditing]);

    const displayedVolume = muted && !isEditing
        ? 0
        : localVolume;

    const VolumeIcon =
        displayedVolume === 0
            ? VolumeX
            : displayedVolume < 50
                ? Volume1
                : Volume2;

    function normalizeValue(value: number | readonly number[]) {
        const next = typeof value === "number"
            ? value
            : value[0] ?? 0;

        return Math.min(100, Math.max(0, Math.round(next)));
    }

    function handleValueChange(value: number | readonly number[]) {
        setIsEditing(true);
        setLocalVolume(normalizeValue(value));
    }

    async function handleValueCommitted(
        value: number | readonly number[]
    ) {
        const nextVolume = normalizeValue(value);

        try {
            await onVolumeChange(nextVolume);

            if (muted && nextVolume > 0) {
                await onMuteChange(false);
            }
        } catch {
            setLocalVolume(volume);
        } finally {
            setIsEditing(false);
        }
    }

    function toggleMute() {
        void onMuteChange(!muted).catch(() => undefined);
    }

    return (
        <div className="flex min-w-0 items-center gap-2">
            <PlayerControlButton
                icon={VolumeIcon}
                label={muted ? "Réactiver le son" : "Couper le son"}
                disabled={disabled}
                onClick={toggleMute}
            />

            <Slider
                className="w-20 shrink-0 xl:w-28"
                value={[displayedVolume]}
                min={0}
                max={100}
                step={1}
                disabled={disabled}
                aria-label="Volume"
                onValueChange={handleValueChange}
                onValueCommitted={(value) => {
                    void handleValueCommitted(value);
                }}
            />

            <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
                {Math.round(displayedVolume)}%
            </span>
        </div>
    );
}
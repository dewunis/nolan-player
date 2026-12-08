import {
    useState,
    type ComponentProps,
} from "react";

import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/common/Icon";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<
    ComponentProps<typeof Input>,
    "type"
> & {
    containerClassName?: string;
};

function PasswordInput({
    className,
    containerClassName,
    disabled,
    ...props
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={cn("relative w-full", containerClassName)}>
            <Input
                {...props}
                disabled={disabled}
                type={visible ? "text" : "password"}
                className={cn("pr-12", className)}
            />

            <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                aria-label={
                    visible
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                }
                aria-pressed={visible}
                onClick={() => setVisible((current) => !current)}
                className="
                    absolute right-2 top-1/2
                    -translate-y-1/2
                    text-muted-foreground
                "
            >
                <Icon
                    icon={visible ? EyeOff : Eye}
                    className="size-5"
                />
            </Button>
        </div>
    );
}

export { PasswordInput };
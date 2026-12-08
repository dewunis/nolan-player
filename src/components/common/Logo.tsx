import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

type LogoProps = Omit<ComponentProps<"img">, "src">;

function Logo({ className, ...props }: LogoProps) {
    return (
        <img
            className={cn("size-10 shrink-0 object-contain", className)}
            draggable={false}
            alt="Nolan Player"
            src={logo}
            {...props}
        />
    );
}

export { Logo };
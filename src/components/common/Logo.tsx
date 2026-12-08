import { useTheme } from "@/app/providers/ThemeProvider";
import logoLight from "@/assets/branding/logo-light.svg";
import logoDark from "@/assets/branding/logo-dark.svg";
import { cn } from "@/lib/utils";

export type LogoProps = {
    variant?: "symbol" | "wordmark";
    /** Symbol dimensions in CSS pixels. Explicit width/height override size. */
    size?: number;
    width?: number;
    height?: number;
    /** Defaults to the application's current theme. */
    theme?: "light" | "dark";
    className?: string;
    label?: string;
    /** Use when adjacent text or a parent control already names the brand. */
    decorative?: boolean;
};

export function Logo({
    variant = "symbol",
    size = 32,
    width = size,
    height = size,
    theme,
    className,
    label = "Nolan Player",
    decorative = false,
}: LogoProps) {
    const { theme: applicationTheme } = useTheme();
    const resolvedTheme = theme ?? applicationTheme;

    return (
        <span
            role={decorative ? undefined : "img"}
            aria-label={decorative ? undefined : label}
            aria-hidden={decorative ? true : undefined}
            className={cn(
                "inline-flex shrink-0 items-center align-middle font-sans",
                resolvedTheme === "dark" ? "text-white" : "text-[#18181F]",
                className,
            )}
            style={{ gap: height * 0.25 }}
        >
            <img
                src={resolvedTheme === "dark" ? logoDark : logoLight}
                width={width}
                height={height}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="block shrink-0 object-contain"
                style={{ width, height }}
            />
            {variant === "wordmark" && (
                <span
                    aria-hidden="true"
                    className="whitespace-nowrap font-semibold tracking-tight"
                    style={{ fontSize: height * 0.625, lineHeight: 1.2 }}
                >
                    Nolan Player
                </span>
            )}
        </span>
    );
}

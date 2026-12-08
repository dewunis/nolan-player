import {
    useEffect,
    useRef,
    useState,
    type CSSProperties,
} from "react";

import { cn } from "@/lib/utils";

type MarqueeTextProps = {
    text: string;
    className?: string;
    speed?: number;
    pauseOnHover?: boolean;
};

function MarqueeText({
    text,
    className,
    speed = 35,
    pauseOnHover = false,
}: MarqueeTextProps) {
    const containerRef = useRef<HTMLSpanElement>(null);
    const textRef = useRef<HTMLSpanElement>(null);

    const [distance, setDistance] = useState(0);

    useEffect(() => {
        const container = containerRef.current;
        const content = textRef.current;

        if (!container || !content) return;

        function measure() {
            if (!container || !content) return;

            setDistance(
                Math.max(
                    0,
                    content.scrollWidth - container.clientWidth
                )
            );
        }

        measure();

        const observer = new ResizeObserver(measure);

        observer.observe(container);
        observer.observe(content);

        return () => observer.disconnect();
    }, [text]);

    const duration = Math.max(
        4,
        distance / Math.max(speed, 1) + 2
    );

    return (
        <span
            ref={containerRef}
            className={cn(
                "marquee-text block min-w-0 overflow-hidden whitespace-nowrap",
                pauseOnHover && "marquee-pause-on-hover",
                className
            )}
            title={text}
        >
            <span
                ref={textRef}
                className={cn(
                    "inline-block w-max whitespace-nowrap",
                    distance > 0 && "marquee-animation"
                )}
                style={
                    {
                        "--marquee-distance": `-${distance}px`,
                        "--marquee-duration": `${duration}s`,
                    } as CSSProperties
                }
            >
                {text}
            </span>
        </span>
    );
}

export { MarqueeText };
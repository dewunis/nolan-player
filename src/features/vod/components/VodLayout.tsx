import type { ReactNode } from "react";

interface VodLayoutProps {
    sidebar: ReactNode;
    toolbar: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
}

export function VodLayout({
    sidebar,
    toolbar,
    children,
    footer,
}: VodLayoutProps) {
    return (
        <div
            className="
        grid h-full min-h-0 w-full
        grid-cols-[240px_minmax(0,1fr)]
        overflow-hidden
      "
        >
            <div className="min-h-0 min-w-0 overflow-hidden">
                {sidebar}
            </div>

            <section
                className="
          flex min-h-0 min-w-0
          flex-col overflow-hidden
        "
            >
                <header className="shrink-0 px-5 py-4">
                    {toolbar}
                </header>

                <div
                    className="
            min-h-0 min-w-0 flex-1
            overflow-hidden
          "
                >
                    {children}
                </div>

                {footer && (
                    <footer className="shrink-0 border-t px-5 py-2">
                        {footer}
                    </footer>
                )}
            </section>
        </div>
    );
}
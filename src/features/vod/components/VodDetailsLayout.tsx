import type { ReactNode } from "react";

import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    VodDetailsBackdrop,
} from "./VodDetailsBackdrop";

interface VodDetailsLayoutProps {
    backdrop: string | null;

    backLabel?: string;

    onBack: () => void;

    children: ReactNode;
}

export function VodDetailsLayout({
    backdrop,

    backLabel = "Retour",

    onBack,

    children,
}: VodDetailsLayoutProps) {
    return (
        <div className="h-full min-h-0 w-full overflow-x-hidden overflow-y-auto bg-background text-foreground">
            <div className="relative isolate min-h-full">
                <VodDetailsBackdrop src={backdrop} />

                <div className="relative z-10 mx-auto max-w-400">
                    <header className="flex items-center px-6 py-5">
                        <Button
                            variant="ghost"
                            onClick={onBack}
                            className="gap-2 hover:bg-transparent"
                        >
                            <ArrowLeft className="size-5" />

                            {backLabel}
                        </Button>
                    </header>

                    <div className="space-y-8 px-6 pb-10">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

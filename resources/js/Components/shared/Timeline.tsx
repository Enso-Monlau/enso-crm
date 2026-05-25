import { ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

// ─── Timeline wrapper ─────────────────────────────────────────────────────────

interface TimelineProps {
    children: ReactNode;
    variant?: "default" | "brand";
}

const lineVariants: Record<string, string> = {
    default: "before:bg-border-line",
    brand:   "before:bg-brand-primary/30",
};

export function Timeline({ children, variant = "default" }: TimelineProps) {
    return (
        <div className={`relative pl-6 space-y-8 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px ${lineVariants[variant]}`}>
            {children}
        </div>
    );
}

// ─── Timeline entry ───────────────────────────────────────────────────────────

interface TimelineEntryProps {
    isOpen: boolean;
    onToggle: () => void;
    headerLeft: ReactNode;
    headerActions?: ReactNode;
    preview: ReactNode;
    children: ReactNode;
    dotVariant?: "primary" | "surface";
}

const dotVariants: Record<string, string> = {
    primary: "w-3.5 h-3.5 bg-brand-primary rounded-full border-2 border-bg-card shadow-sm absolute -left-[30px] top-1",
    surface: "w-3 h-3 bg-brand-surface border-2 border-brand-primary rounded-full shadow-sm absolute -left-[28px] top-1",
};

export function TimelineEntry({
    isOpen,
    onToggle,
    headerLeft,
    headerActions,
    preview,
    children,
    dotVariant = "primary",
}: TimelineEntryProps) {
    return (
        <div className="relative group">
            <div className={dotVariants[dotVariant]} />
            <div className="flex flex-col gap-2">
                <div
                    className="flex items-center justify-between gap-4 cursor-pointer select-none"
                    onClick={onToggle}
                >
                    <div className="flex items-center gap-2">{headerLeft}</div>
                    <div className="flex items-center gap-2">
                        {headerActions}
                        {isOpen
                            ? <ChevronDown size={16} className="text-text-muted" />
                            : <ChevronRight size={16} className="text-text-muted" />
                        }
                    </div>
                </div>

                {!isOpen ? (
                    <div className="cursor-pointer" onClick={onToggle}>{preview}</div>
                ) : (
                    children
                )}
            </div>
        </div>
    );
}

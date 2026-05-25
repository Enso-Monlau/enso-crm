import { BookOpen, CalendarClock, X } from "lucide-react";

interface CollectionItemProps {
    name: string;
    dueDate?: string | null;
    subtitle?: string | null;
    onRemove?: () => void;
    showIcon?: boolean;
    muted?: boolean;
    className?: string;
}

export function CollectionItem({ name, dueDate, subtitle, onRemove, showIcon = true, muted = false, className }: CollectionItemProps) {
    const dateLabel = dueDate
        ? new Date(dueDate).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
        : null;

    return (
        <div className={`flex items-center justify-between px-5 py-4 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line shadow-sm transition-all hover:bg-bg-app/50 ${muted ? "opacity-75" : ""} ${className ?? ""}`}>
            <div className="flex items-center gap-3 min-w-0 flex-1">
                {showIcon && (
                    <div className="w-10 h-10 rounded-full bg-bg-app flex items-center justify-center shrink-0 text-text-muted">
                        <BookOpen size={18} />
                    </div>
                )}
                <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-text-main truncate font-sans">{name}</span>
                    {subtitle && (
                        <span className="text-xs text-text-muted font-sans mt-0.5 truncate">{subtitle}</span>
                    )}
                    {dateLabel && (
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-text-muted mt-0.5">
                            <CalendarClock size={12} />
                            Límite: {dateLabel}
                        </span>
                    )}
                </div>
            </div>
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    className="text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors shrink-0 p-2 rounded-lg"
                >
                    <X size={18} />
                </button>
            )}
        </div>
    );
}

import { ReactNode } from "react";

interface EmptyStateProps {
    icon: ReactNode;
    message: string;
    className?: string;
}

export function EmptyState({ icon, message, className }: EmptyStateProps) {
    return (
        <div className={`flex flex-col items-center gap-3 text-text-muted ${className ?? "py-12"}`}>
            <span className="opacity-40 flex">{icon}</span>
            <p className="text-sm italic font-sans">{message}</p>
        </div>
    );
}

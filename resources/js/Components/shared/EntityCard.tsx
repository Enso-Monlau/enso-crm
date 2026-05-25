import { ReactNode } from "react";

interface EntityCardProps {
    icon: ReactNode;
    name: string;
    subtitle?: string;
    badge?: ReactNode;
}

export function EntityCard({ icon, name, subtitle, badge }: EntityCardProps) {
    return (
        <div className="flex items-center gap-4 px-5 py-4 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line shadow-sm">
            <div className="w-10 h-10 rounded-full bg-brand-surface flex items-center justify-center shrink-0 text-brand-primary">
                {icon}
            </div>
            <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                <span className="text-sm font-bold text-text-main truncate font-sans">{name}</span>
                {subtitle && <span className="text-xs text-text-muted truncate font-sans">{subtitle}</span>}
            </div>
            {badge && <div className="shrink-0">{badge}</div>}
        </div>
    );
}

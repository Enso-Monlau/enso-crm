import { ReactNode, Children } from "react";

// ─── InfoSection ──────────────────────────────────────────────────────────────
// Horizontal bar of items separated by vertical dividers.
// Usage: wrap <InfoItem> children inside <InfoSection>.

interface InfoSectionProps {
    children: ReactNode;
}

export function InfoSection({ children }: InfoSectionProps) {
    const items = Children.toArray(children).filter(Boolean);

    return (
        <div className="flex flex-wrap items-center gap-4 px-6 py-4 bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line text-sm text-text-muted font-sans shadow-sm">
            {items.map((child, i) => (
                <>
                    {i > 0 && <div key={`sep-${i}`} className="w-px h-6 bg-border-line" />}
                    {child}
                </>
            ))}
        </div>
    );
}

// ─── InfoItem ─────────────────────────────────────────────────────────────────

interface InfoItemProps {
    icon?: ReactNode;
    children: ReactNode;
}

export function InfoItem({ icon, children }: InfoItemProps) {
    return (
        <div className="flex items-center gap-2">
            {icon}
            {children}
        </div>
    );
}

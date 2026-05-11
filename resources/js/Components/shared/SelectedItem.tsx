import React from 'react';
import { X } from 'lucide-react';

export interface SelectedItemProps {
    title: string;
    subtitle?: string;
    badge?: React.ReactNode;
    onRemove?: () => void;
}

export const SelectedItem: React.FC<SelectedItemProps> = ({
    title,
    subtitle,
    badge,
    onRemove,
}) => {
    return (
        <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card outline-1 -outline-offset-1 outline-border-line">
            <div className="flex flex-col min-w-0 gap-0.5">
                <div className="flex items-center gap-2">
                    {badge}
                    <span className="text-sm font-medium text-text-main truncate font-sans">
                        {title}
                    </span>
                </div>
                {subtitle && (
                    <span className="text-xs text-text-muted truncate font-sans">
                        {subtitle}
                    </span>
                )}
            </div>

            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    className="text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors p-1.5 shrink-0 rounded-md"
                    aria-label="Quitar elemento"
                    title="Quitar elemento"
                >
                    <X size={16} strokeWidth={2.5} />
                </button>
            )}
        </div>
    );
};
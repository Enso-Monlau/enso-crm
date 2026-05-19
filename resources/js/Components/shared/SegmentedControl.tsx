import React from 'react';

export interface SegmentedOption {
    label: string;
    value: string;
    icon?: React.ReactNode;
}

interface SegmentedControlProps {
    label?: string;
    options: SegmentedOption[];
    value: string;
    onChange: (value: string) => void;
    className?: string;
    fullWidth?: boolean; // Útil para móviles o formularios
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
    label,
    options,
    value,
    onChange,
    className = '',
    fullWidth = false,
}) => {
    return (
        <div className={`flex flex-col gap-2 ${fullWidth ? 'w-full' : 'inline-flex'} ${className}`}>
            {label && (
                <span className="text-sm font-bold text-text-main font-sans">
                    {label}
                </span>
            )}

            <div className="flex items-center gap-1 p-1 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                {options.map((option) => {
                    const isActive = option.value === value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => onChange(option.value)}
                            className={`
                                flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
                                text-sm font-semibold font-sans transition-all duration-200 ease-in-out
                                focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
                                ${isActive
                                    ? 'bg-bg-card text-brand-primary outline-1 -outline-offset-1 outline-border-line shadow-sm'
                                    : 'text-text-muted hover:text-text-main hover:bg-bg-card/50 outline-transparent'
                                }
                            `}
                            aria-pressed={isActive}
                        >
                            {option.icon && (
                                <span className={isActive ? 'text-brand-primary' : 'text-text-muted'}>
                                    {option.icon}
                                </span>
                            )}
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
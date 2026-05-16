import React from 'react';
import { ChevronRight } from 'lucide-react';
import { IconWrapper, IconTheme } from '../ui/IconWrapper';

interface QuickActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    title: string;
    icon: React.ReactNode;
    theme?: IconTheme; 
}

export const QuickActionButton: React.FC<QuickActionButtonProps> = ({ 
    title, 
    icon, 
    theme = 'brand',
    className = '', 
    ...props 
}) => {
    return (
        <button 
            type="button"
            className={`
                group w-full h-16 px-4 py-3
                bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-transparent
                flex justify-between items-center gap-4 text-left
                transition-all duration-200 ease-in-out
                hover:bg-brand-surface hover:outline-brand-primary/30
                focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-primary
                ${className}
            `}
            {...props}
        >
            <IconWrapper 
                icon={icon} 
                theme={theme} 
                variant="circle" 
                className="transition-transform duration-200 group-hover:scale-105 shrink-0"
            />

            <div className="flex-1 min-w-0">
                <span className="block text-sm font-semibold font-sans text-text-main truncate transition-colors group-hover:text-brand-primary">
                    {title}
                </span>
            </div>

            <div className="text-text-muted transition-all duration-200 group-hover:text-brand-primary group-hover:translate-x-1 shrink-0">
                <ChevronRight size={18} strokeWidth={2.5} />
            </div>
        </button>
    );
};
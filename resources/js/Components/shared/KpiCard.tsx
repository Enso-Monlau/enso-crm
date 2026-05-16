import React from 'react';
import { IconWrapper, IconTheme } from '../ui/IconWrapper';

interface KpiCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string; 
    trendColor?: 'default' | 'green' | 'red'; 
    theme?: IconTheme;
    className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({ 
    title, 
    value, 
    icon, 
    trend,
    trendColor = 'default',
    theme = 'brand',
    className = ''
}) => {
    
    const trendStyles = {
        default: "text-text-muted bg-bg-app",
        green: "text-state-success bg-state-success-subtle",
        red: "text-state-error bg-state-error-subtle"
    };

    return (
        <div className={`w-full bg-bg-card p-6 rounded-2xl outline-1 -outline-offset-1 outline-border-line shadow-sm flex flex-col gap-4 ${className}`}>
            
            <div className="flex justify-between items-start">
                <IconWrapper 
                    icon={icon} 
                    theme={theme} 
                    variant="circle" 
                />
                
                {trend && (
                    <span className={`text-xs font-bold font-sans px-2.5 py-1 rounded-full ${trendStyles[trendColor]}`}>
                        {trend}
                    </span>
                )}
            </div>

            <div className="flex flex-col gap-1 mt-2">
                <span className="text-text-muted text-sm font-semibold font-sans">
                    {title}
                </span>
                <div className="flex items-baseline gap-2">
                    <span className="text-text-main text-3xl font-bold font-sans tracking-tight">
                        {value}
                    </span>
                </div>
            </div>

        </div>
    );
};
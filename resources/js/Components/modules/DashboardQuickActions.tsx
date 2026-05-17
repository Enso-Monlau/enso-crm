import React from 'react';

interface DashboardQuickActionsProps {
    title?: string;
    children: React.ReactNode;
    className?: string;
}

export const DashboardQuickActions: React.FC<DashboardQuickActionsProps> = ({
    title = "Acciones rápidas",
    children,
    className = ''
}) => {
    return (
        <div 
            className={`
                w-full p-6 
                bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-2xl shadow-sm 
                flex flex-col justify-start items-start gap-5 
                ${className}
            `}
        >
            <h2 className="text-text-main text-lg font-bold font-sans tracking-tight">
                {title}
            </h2>

            <div className="w-full flex flex-col gap-3">
                {children}
            </div>
        </div>
    );
};
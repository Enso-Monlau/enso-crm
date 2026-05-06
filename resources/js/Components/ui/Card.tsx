import React from "react";
interface CardProps {
    children: React.ReactNode;
    className?: string;
    noPadding?: boolean;
}
export const Card: React.FC<CardProps> = ({
    children,
    className = "",
    noPadding = false,
}) => {
    return (
        <div
            className={`bg-bg-card border-t-2 border-brand-primary/50 rounded-lg shadow-sm flex flex-col justify-start items-start ${noPadding ? "" : "p-6"} ${className}`}
        >
            {children}
        </div>
    );
};

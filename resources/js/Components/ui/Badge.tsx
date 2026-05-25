import React from 'react';

export type BadgeVariant = 'green' | 'red' | 'gray' | 'brand' | 'yellow' | 'blue';

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string; 
  variant?: BadgeVariant;
  withDot?: boolean; 
}

export const Badge: React.FC<BadgeProps> = ({ 
  label, 
  variant = 'gray', 
  withDot = true,
  className = '',
  ...props 
}) => {
  
  const styles: Record<BadgeVariant, string> = {
    green:  "bg-state-success-subtle text-state-success outline-state-success/30",  
    yellow: "bg-state-warning-subtle text-state-warning outline-state-warning/30",
    red:    "bg-state-error-subtle text-state-error outline-state-error/30",      
    gray:   "bg-state-info-subtle text-state-info outline-state-info/30",        
    brand:  "bg-brand-surface text-brand-primary outline-brand-primary/30",
    blue:   "bg-blue-50 text-blue-600 outline-blue-600/30"
  };

  return (
    <div 
      className={`
        inline-flex justify-center items-center gap-1.5 
        px-2 py-1 min-h-[22px]
        rounded-md outline-1 -outline-offset-1
        text-xs font-semibold font-sans whitespace-nowrap
        transition-colors duration-200
        ${styles[variant]}
        ${className} 
      `}
      {...props} 
    >
      {withDot && (
        <svg viewBox="0 0 6 6" aria-hidden="true" className="h-1.5 w-1.5 fill-current shrink-0">
            <circle cx="3" cy="3" r="3" />
        </svg>
      )}
      
      {label && (
        <span className="text-center leading-none mt-[1px]">{label}</span>
      )}
    </div>
  );
};
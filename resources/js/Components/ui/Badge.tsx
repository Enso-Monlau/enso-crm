import React from 'react';

export type BadgeVariant = 'green' | 'red' | 'gray' | 'blue' | 'yellow';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  withDot?: boolean; 
}

export const Badge: React.FC<BadgeProps> = ({ 
  label, 
  variant = 'gray', 
  withDot = true 
}) => {
  
  const styles: Record<BadgeVariant, string> = {
    green: "bg-badge-green-bg text-badge-green-text",   
    red: "bg-badge-red-bg text-badge-red-text",      
    gray: "bg-badge-gray-bg text-badge-gray-text",     
    blue: "bg-badge-blue-bg text-badge-blue-text",     
    yellow: "bg-badge-yellow-bg text-badge-yellow-text" 
  };

  return (
    <span className={`
      inline-flex items-center justify-center gap-1.5 
      px-2.5 py-0.5 h-6 
      rounded-full 
      text-xs font-medium whitespace-nowrap
      border border-transparent /* Para evitar saltos si algún día añades bordes */
      transition-colors
      ${styles[variant]}
    `}>
      
      {withDot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-90" />
      )}
      
      {label}
    </span>
  );
};
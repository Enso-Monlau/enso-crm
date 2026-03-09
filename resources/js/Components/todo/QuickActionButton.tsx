import React from 'react';
import { ChevronRight } from 'lucide-react';

interface QuickActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  title: string;
  icon: React.ReactNode;
  description?: string; 
}

export const QuickActionButton: React.FC<QuickActionButtonProps> = ({ 
  title, 
  icon, 
  className = '', 
  ...props 
}) => {
  return (
    <button 
      className={`
        group relative w-full h-16 px-3 
        bg-white rounded-lg shadow-sm border border-transparent
        hover:shadow-md hover:border-primary/20 
        transition-all duration-200 ease-in-out
        flex items-center gap-3 text-left
        ${className}
      `}
      {...props}
    >
      <div className="w-10 h-10 flex items-center justify-center rounded-md bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-200">
        <span className="[&>svg]:w-5 [&>svg]:h-5">
            {icon}
        </span>
      </div>

      <div className="flex-1">
        <span className="block text-base font-medium text-gray-900 group-hover:text-primary transition-colors">
          {title}
        </span>
      </div>

      <div className="text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all duration-200">
        <ChevronRight size={20} />
      </div>
    </button>
  );
};
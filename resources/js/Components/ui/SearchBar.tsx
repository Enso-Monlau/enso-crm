import React, { useEffect } from 'react';
import { Search } from 'lucide-react';

type SearchVariant = 'default' | 'compact';

interface SearchBarProps {
  className?: string;
  onClick?: () => void;
  variant?: SearchVariant;
  shortcut?: string; 
}

export const SearchBar: React.FC<SearchBarProps> = ({ 
  className, 
  onClick, 
  variant = 'default',
}) => {
  
  const isCompact = variant === 'compact';

  useEffect(() => {
    if (isCompact) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClick?.(); 
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    
    return () => window.removeEventListener('keydown', handleKeyDown);
    
  }, [onClick, isCompact]); 

  return (
    <button
      onClick={onClick}
      className={`
        group flex items-center gap-2
        px-3 py-2.5
        bg-background hover:bg-gray-200 
        rounded-lg border border-transparent 
        focus:outline-none focus:ring-2 focus:ring-primary/20
        ${!isCompact ? 'focus:border-primary/50' : 'focus:border-gray-300'}
        transition-all duration-200 cursor-text
        w-full 
        ${className}
      `}
    >
      <Search className={`${isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-gray-400 group-hover:text-gray-500`} />

      <span className={`flex-1 text-left font-light text-text-secondary truncate ${isCompact ? 'text-xs' : 'text-sm'}`}>
        {isCompact ? 'Search...' : 'Search assets, users, contracts...'}
      </span>

      {!isCompact && (
        <div className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded border border-border bg-white shadow-sm">
          <span className="text-[10px] font-medium text-text-secondary font-sans">
              Ctrl + K
          </span>
        </div>
      )}
    </button>
  );
};
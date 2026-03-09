import React, { useEffect } from 'react';
import { Search } from 'lucide-react';

type SearchVariant = 'default' | 'compact';

interface SearchBarProps {
  className?: string;
  onClick?: () => void;
  variant?: SearchVariant;
}

export const SearchBar: React.FC<SearchBarProps> = ({ 
  className = "", 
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
        group flex items-center justify-center gap-2.5
        ${isCompact ? 'h-8 px-2' : 'h-10 px-3 py-2.5'}
        bg-bg-app hover:bg-border-line 
        rounded-lg border border-transparent 
        transition-all duration-200 cursor-text
        w-full focus:outline-2 focus:-outline-offset-2 focus:outline-brand-primary
        ${className}
      `}
    >
      <div className={`${isCompact ? 'w-5 h-3' : 'w-7 h-4'} flex justify-center items-center text-text-muted group-hover:text-text-body transition-colors`}>
        <Search size={isCompact ? 14 : 16} strokeWidth={2.5} />
      </div>

      <span className={`flex-1 text-left font-light text-text-muted truncate font-sans ${isCompact ? 'text-xs' : 'text-sm'}`}>
        {isCompact ? 'Search...' : 'Search users, games, collections...'}
      </span>

      {!isCompact && (
        <div className="hidden sm:flex p-1.25px rounded outline -outline-offset-1 outline-border-line bg-bg-card shadow-sm overflow-hidden transition-colors group-hover:bg-white">
          <span className="text-center justify-center text-text-muted text-[10px] font-light font-sans leading-none">
            Ctrl + K
          </span>
        </div>
      )}
    </button>
  );
};
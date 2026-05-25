import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/Components/ui/Button';

interface TableToolbarProps {
  search?: React.ReactNode;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
  className?: string;
}

export const TableToolbar: React.FC<TableToolbarProps> = ({
  search,
  filters,
  actions,
  onClearFilters,
  hasActiveFilters = false,
  className = '',
}) => {
  return (
    <div
      className={`
        flex justify-between items-center w-full
        px-6 py-3.5
        bg-bg-card rounded-lg shadow-sm
        outline-1 -outline-offset-1 outline-border-line
        gap-4
        ${className}
      `}
    >
      <div className="flex items-center gap-4 flex-1">

        {search && (
          <div className="w-full max-w-sm">
            {search}
          </div>
        )}

        {filters && (
          <div className="flex items-center gap-3">
            {filters}
          </div>
        )}

        {onClearFilters && hasActiveFilters && (
          <Button
            variant="ghost"
            icon={<X size={14} />}
            iconPosition="left"
            onClick={onClearFilters}
            className="shrink-0 text-text-muted hover:text-state-error"
          >
            Limpiar
          </Button>
        )}

      </div>

      {actions && (
        <div className="flex items-center gap-3 shrink-0">
          {actions}
        </div>
      )}

    </div>
  );
};

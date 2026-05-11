import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({ className = '', ...props }) => (
  <div className="w-full overflow-x-auto">
    <table className={`w-full text-sm text-left border-collapse table-fixed ${className}`} {...props} />
  </div>
);

export const TableHeader: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className = '', ...props }) => (
  <thead className={`bg-bg-card text-xs font-bold text-text-muted uppercase tracking-wide border-b border-border-line ${className}`} {...props} />
);

export const TableBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className = '', ...props }) => (
  <tbody className={`divide-y divide-border-line bg-bg-card ${className}`} {...props} />
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({ className = '', ...props }) => (
  <tr className={`hover:bg-brand-surface/40 transition-colors duration-150 group ${className}`} {...props} />
);

interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
}

export const TableHead: React.FC<TableHeadProps> = ({ className = '', children, sortable, ...props }) => (
  // Se asegura la alineación a la izquierda por defecto
  <th className={`px-5 py-4 font-medium align-middle text-left ${className}`} {...props}>
    {/* Se cambió 'justify-center' por 'justify-start' para alinear con las celdas */}
    <div className={`flex items-center justify-start gap-2 ${sortable ? 'cursor-pointer hover:text-brand-primary transition-colors group-hover:text-brand-primary' : ''}`}>
      <span className="truncate">{children}</span>
      {sortable && <ChevronDown size={14} className="text-text-muted shrink-0 transition-transform" strokeWidth={2.5} />}
    </div>
  </th>
);

export const TableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({ className = '', ...props }) => (
  // Padding alineado exactamente con el TableHead
  <td className={`px-5 py-4 align-middle text-text-main ${className}`} {...props} />
);
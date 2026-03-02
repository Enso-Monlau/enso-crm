import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({ className, ...props }) => (
  // 1. Quitamos el div wrapper con overflow-x-auto
  <div className="w-full bg-white">
    {/* 2. Añadimos 'table-fixed' a la tabla */}
    <table className={`w-full table-fixed text-sm text-left ${className}`} {...props} />
  </div>
);

export const TableHeader: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <thead className={`bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200 ${className}`} {...props} />
);

export const TableBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({ className, ...props }) => (
  <tbody className={`divide-y divide-gray-200 bg-white ${className}`} {...props} />
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({ className, ...props }) => (
  <tr className={`hover:bg-gray-50/50 transition-colors ${className}`} {...props} />
);

interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
}
export const TableHead: React.FC<TableHeadProps> = ({ className, children, sortable, ...props }) => (
  // 3. Opcional pero recomendado: un 'truncate' aquí evita que títulos largos rompan el layout
  <th className={`px-6 py-3 font-medium align-middle truncate ${className}`} {...props}>
    <div className="flex items-center gap-1 cursor-pointer group">
      {children}
      {sortable && <ChevronDown size={14} className="text-gray-400 group-hover:text-gray-600 shrink-0" />}
    </div>
  </th>
);

export const TableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({ className, ...props }) => (
  // El min-w-0 es clave para que Flexbox no empuje el contenido fuera de la celda
  <td className={`px-6 py-4 align-middle text-gray-900 break-words min-w-0 ${className}`} {...props} />
);
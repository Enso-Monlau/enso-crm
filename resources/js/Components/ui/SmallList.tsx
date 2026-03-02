import React from "react";
import { ChevronRight, Box } from "lucide-react";

interface Item {
  id: string;
  name: string;
  detail?: string; // Opcional, por si quieres mostrar algo más
}

interface SmallListProps {
  title: string;
  items?: Item[] | null;
  icon?: React.ReactNode;
  emptyMessage?: string;
  className?: string;
  onItemClick?: (id: string) => void; // Opcional: para navegar al detalle
}

export const SmallList: React.FC<SmallListProps> = ({
  title,
  items = [],
  icon,
  emptyMessage = "No items found",
  className = "",
  onItemClick,
}) => {
  const safeItems = items || [];

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* Header con Título y Contador */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <div className="flex items-center gap-2">
          {icon || <Box size={14} className="text-gray-400" />}
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
            {title}
          </span>
        </div>
        <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
          {safeItems.length}
        </span>
      </div>

      {/* Lista Scrollable */}
      <div className="bg-gray-50/50 rounded-lg border border-gray-100 overflow-hidden">
        {safeItems.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-400 italic">
            {emptyMessage}
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto divide-y divide-gray-100 scrollbar-thin scrollbar-thumb-gray-200">
            {safeItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onItemClick && onItemClick(item.id)}
                className={`group flex items-center justify-between p-3 text-sm transition-colors ${
                  onItemClick
                    ? "cursor-pointer hover:bg-white hover:text-primary"
                    : "text-gray-600"
                }`}
              >
                <div className="flex flex-col truncate">
                  <span className="font-medium truncate">{item.name}</span>
                  {item.detail && (
                    <span className="text-xs text-gray-400">{item.detail}</span>
                  )}
                </div>
                
                {/* Icono de flecha solo si es clickeable */}
                {onItemClick && (
                  <ChevronRight
                    size={14}
                    className="text-gray-300 group-hover:text-primary transition-colors"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
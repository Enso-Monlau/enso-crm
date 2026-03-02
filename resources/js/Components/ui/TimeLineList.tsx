import React from 'react';
import { History, User } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export interface TimelineEvent {
  id: string;
  title: string;          // Ej: El nombre del usuario
  subtitle?: string;      // Ej: El email
  startDate: string;      // Fecha ISO
  endDate?: string | null;// Fecha ISO (null significa que es el actual)
  notes?: string;
}

interface TimelineListProps {
  title?: string;
  events?: TimelineEvent[] | null;
  emptyMessage?: string;
  className?: string;
}

export const TimelineList: React.FC<TimelineListProps> = ({
  title = "Historial",
  events = [],
  emptyMessage = "No hay registros históricos.",
  className = "",
}) => {
  const safeEvents = events || [];

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* Header igual que tu SmallList para mantener consistencia UI */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <div className="flex items-center gap-2">
          <History size={14} className="text-gray-400" />
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
            {title}
          </span>
        </div>
        <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
          {safeEvents.length}
        </span>
      </div>

      {/* Contenedor del Timeline */}
      <div className="mt-4 flow-root">
        {safeEvents.length === 0 ? (
          <div className="p-4 text-center text-sm text-gray-400 italic bg-gray-50/50 rounded-lg border border-gray-100">
            {emptyMessage}
          </div>
        ) : (
          <ul className="-mb-8">
            {safeEvents.map((event, eventIdx) => {
              const isCurrent = event.endDate == null;

              return (
                <li key={event.id}>
                  <div className="relative pb-8">
                    {/* Línea vertical conectora (no se pinta en el último elemento) */}
                    {eventIdx !== safeEvents.length - 1 ? (
                      <span
                        className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                        aria-hidden="true"
                      />
                    ) : null}

                    <div className="relative flex space-x-3">
                      {/* Bolita de Estado */}
                      <div>
                        <span
                          className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                            isCurrent ? 'bg-green-500' : 'bg-gray-300'
                          }`}
                        >
                          <User size={14} className="text-white" />
                        </span>
                      </div>
                      
                      {/* Contenido del Evento */}
                      <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                        <div className="flex flex-col">
                          <p className="text-sm text-gray-800 font-medium">
                            {event.title}
                          </p>
                          {event.subtitle && (
                            <p className="text-xs text-gray-500">{event.subtitle}</p>
                          )}
                          {event.notes && (
                            <p className="mt-1 text-xs text-gray-400 italic">
                              "{event.notes}"
                            </p>
                          )}
                        </div>
                        
                        {/* Fechas */}
                        <div className="whitespace-nowrap text-right text-xs text-gray-500 flex flex-col items-end">
                          <span>
                            {formatDate(event.startDate)}
                          </span>
                          {isCurrent ? (
                            <span className="text-green-600 font-bold mt-1 bg-green-50 px-2 py-0.5 rounded">
                              Actual
                            </span>
                          ) : (
                            <span className="text-gray-400">
                              hasta {formatDate(event.endDate!)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
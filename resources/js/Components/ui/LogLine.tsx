import React from 'react';

export type LogLevel = 'success' | 'warning' | 'error' | 'info';

interface LogLineProps {
  message: string;
  timestamp: string;
  level?: LogLevel;
  className?: string;
}

export const LogLine: React.FC<LogLineProps> = ({
  message,
  timestamp,
  level = 'info',
  className = ''
}) => {
  
  // Mapeamos a tus tokens de estado, pero adaptados para brillar sobre negro.
  // Añadimos un fondo hiper-sutil (opacity 10-20%) y un borde izquierdo para escaneo rápido.
  const levelStyles: Record<LogLevel, string> = {
    success: 'border-state-success text-state-success bg-state-success/10',
    warning: 'border-state-warning text-state-warning bg-state-warning/10',
    error: 'border-state-error text-state-error bg-state-error/20',
    info: 'border-transparent text-gray-300 hover:bg-white/5' // Blanco/gris para neutrales
  };

  return (
    <div 
      className={`
        flex items-start gap-3 
        w-full px-3 py-1.5 
        border-l-2 
        font-mono text-xs leading-relaxed tracking-tight
         transition-colors duration-150
        ${levelStyles[level]}
        ${className}
      `}
    >
      {/* Timestamp: Siempre apagado para no distraer del mensaje real */}
      <span className="text-gray-500 shrink-0 select-none">
        [{timestamp}]
      </span>
      
      {/* Mensaje principal */}
      <span className="flex-1 break-words">
        {message}
      </span>
    </div>
  );
};
import React from 'react';
import { CalendarClock, BookOpen, TriangleAlert, Clock } from 'lucide-react';

export type EventTheme = 'brand' | 'fp' | 'eso' | 'gray' | 'warning' | 'pending';

interface EventBadgeProps {
  time?: string;
  label: string;
  theme?: EventTheme;
  type?: 'appointment' | 'collection';
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
}

export const EventBadge: React.FC<EventBadgeProps> = ({
  time,
  label,
  theme = 'brand',
  type,
  onClick,
  className = ''
}) => {

  const themeStyles: Record<EventTheme, string> = {
    brand:   'bg-brand-surface   border-brand-primary   text-brand-primary',
    fp:      'bg-fp-surface      border-fp-primary      text-fp-primary',
    eso:     'bg-eso-surface     border-eso-primary     text-eso-primary',
    gray:    'bg-bg-app          border-text-muted      text-text-body',
    warning: 'bg-state-warning-subtle border-state-warning text-state-warning',
    pending: 'bg-state-warning-subtle/60 border-state-warning/50 text-state-warning',
  };

  const icon =
    theme === 'warning'         ? <TriangleAlert size={10} className="shrink-0 opacity-90" /> :
    theme === 'pending'         ? <Clock         size={10} className="shrink-0 opacity-70" /> :
    type  === 'appointment'     ? <CalendarClock size={10} className="shrink-0 opacity-70" /> :
    type  === 'collection'      ? <BookOpen      size={10} className="shrink-0 opacity-70" /> :
    null;

  return (
    <div
      onClick={onClick}
      className={`
        w-full p-2.5 overflow-hidden
        border-l-[3px]
        inline-flex justify-start items-center gap-1.5
        transition-colors duration-200
        ${onClick ? 'cursor-pointer hover:opacity-80' : ''}
        ${themeStyles[theme]}
        ${className}
      `}
    >
      {icon}
      <span className="text-xs font-medium font-sans truncate text-left">
        {time ? `${time} - ${label}` : label}
      </span>
    </div>
  );
};

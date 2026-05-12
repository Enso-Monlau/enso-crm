import React from 'react';
import { CalendarDay, CalendarEvent } from '../shared/CalendarDay';

export interface DayData {
  date: string;
  dayNumber: number;
  isToday: boolean;
  isCurrentMonth: boolean;
  events: CalendarEvent[];
}

interface CalendarMonthGridProps {
  days: DayData[];
  onDayClick?: (date: string) => void;
  onEventClick?: (event: CalendarEvent) => void;
  className?: string;
}

export const CalendarMonthGrid: React.FC<CalendarMonthGridProps> = ({
  days,
  onDayClick,
  onEventClick,
  className = ''
}) => {

  const weekDays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  return (
    <div
      className={`
        w-full bg-bg-card rounded-lg
        border border-border-line
        overflow-hidden flex flex-col
        ${className}
      `}
    >
      <div className="grid grid-cols-7 w-full border-b border-border-line bg-bg-app/30">
        {weekDays.map((dayName) => (
          <div
            key={dayName}
            className="py-3 text-center text-sm font-medium font-sans text-text-body"
          >
            {dayName}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 w-full">
        {days.map((day) => (
          <CalendarDay
            key={day.date}
            day={day.dayNumber}
            isToday={day.isToday}
            isCurrentMonth={day.isCurrentMonth}
            events={day.events}
            onClick={() => onDayClick?.(day.date)}
            onEventClick={onEventClick}
            className="outline outline-offset-1 outline-border-line"
          />
        ))}
      </div>
    </div>
  );
};

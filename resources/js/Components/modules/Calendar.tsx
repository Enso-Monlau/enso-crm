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
    const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

    return (
        <div
            className={`
                w-full bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line 
                overflow-hidden shadow-sm flex flex-col
                ${className}
            `}
        >
            {/* Cabecera de días */}
            <div className="grid grid-cols-7 w-full border-b border-border-line bg-bg-app/50">
                {weekDays.map((dayName) => (
                    <div
                        key={dayName}
                        className="py-3 text-center text-xs font-bold font-sans text-text-muted uppercase tracking-widest"
                    >
                        {dayName}
                    </div>
                ))}
            </div>

            {/* Cuadrícula de 1px usando gap */}
            <div className="grid grid-cols-7 w-full bg-border-line gap-px">
                {days.map((day) => (
                    <CalendarDay
                        key={day.date}
                        day={day.dayNumber}
                        isToday={day.isToday}
                        isCurrentMonth={day.isCurrentMonth}
                        events={day.events}
                        onClick={() => onDayClick?.(day.date)}
                        onEventClick={onEventClick}
                    />
                ))}
            </div>
        </div>
    );
};
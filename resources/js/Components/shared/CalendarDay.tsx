import React from 'react';
import { EventBadge, EventTheme } from '../ui/EventBadge';

export interface CalendarEvent {
    id: string | number;
    time?: string;
    label: string;
    type?: 'appointment' | 'collection';
    theme?: EventTheme;
    status?: string;
    rejectedByFamily?: string;
    isOnline?: boolean;
    location?: string;
    meetingLink?: string;
    startDate?: string;
    startTime?: string;
    endDate?: string;
    endTime?: string;
    attendees?: { id: string; name: string }[];
}

interface CalendarDayProps {
    day: number;
    isToday?: boolean;
    isCurrentMonth?: boolean;
    events?: CalendarEvent[];
    onClick?: () => void;
    onEventClick?: (event: CalendarEvent) => void;
    className?: string;
}

export const CalendarDay: React.FC<CalendarDayProps> = ({
    day,
    isToday = false,
    isCurrentMonth = true,
    events = [],
    onClick,
    onEventClick,
    className = ''
}) => {

    const getDayNumberStyles = () => {
        const base = "w-8 h-8 flex items-center justify-center text-sm font-bold font-sans rounded-full shrink-0 transition-colors";
        if (isToday)          return `${base} bg-brand-primary text-white shadow-sm`;
        if (!isCurrentMonth)  return `${base} text-text-muted/50 font-medium`;
        return `${base} text-text-main`;
    };

    const resolveTheme = (event: CalendarEvent): EventTheme => {
        if (event.theme) return event.theme;
        return event.type === 'appointment' ? 'brand' : 'gray';
    };

    return (
        <div
            onClick={onClick}
            className={`
                w-full min-h-[120px] p-2
                bg-bg-card flex flex-col items-end gap-1.5
                overflow-hidden transition-colors
                ${onClick ? 'cursor-pointer hover:bg-bg-app/60' : ''}
                ${!isCurrentMonth ? 'bg-bg-app/20' : ''}
                ${className}
            `}
        >
            <div className={getDayNumberStyles()}>
                {day}
            </div>

            {events.length > 0 && (
                <div className="w-full flex flex-col items-start gap-1 overflow-y-auto pr-1 pb-1 scrollbar-hide">
                    {events.map((event) => (
                        <EventBadge
                            key={event.id}
                            time={event.time}
                            label={event.label}
                            theme={resolveTheme(event)}
                            type={event.type}
                            onClick={
                                onEventClick
                                    ? (e) => { e.stopPropagation(); onEventClick(event); }
                                    : undefined
                            }
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
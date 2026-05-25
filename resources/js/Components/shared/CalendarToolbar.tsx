import React from "react";
import {
    ChevronLeft,
    ChevronRight,
    CalendarPlus,
    ArrowLeft,
} from "lucide-react";
import { Button } from "../ui/Button";

interface CalendarToolbarProps {
    currentDateLabel: string;
    onTodayClick: () => void;
    onPrevClick: () => void;
    onNextClick: () => void;
    onAddEventClick: () => void;
    className?: string;
}

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
    currentDateLabel,
    onTodayClick,
    onPrevClick,
    onNextClick,
    onAddEventClick,
    className = "",
}) => {
    return (
        <div
            className={`
                flex flex-col sm:flex-row justify-between items-center w-full gap-4
                px-6 py-4 bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line shadow-sm
                ${className}
            `}
        >
            <div className="flex-1 flex justify-start w-full sm:w-auto">
                <Button
                    icon={<ArrowLeft size={16} />}
                    variant="ghost"
                    onClick={onTodayClick}
                >
                    Hoy
                </Button>
            </div>

            <div className="flex-1 flex justify-center items-center gap-3 w-full sm:w-auto">
                <Button
                    variant="ghost"
                    icon={<ChevronLeft size={20} />}
                    onClick={onPrevClick}
                    aria-label="Mes anterior"
                    className="p-2"
                />
                <h2 className="w-48 text-center text-text-main text-lg font-bold font-sans capitalize tracking-tight">
                    {currentDateLabel}
                </h2>
                <Button
                    variant="ghost"
                    icon={<ChevronRight size={20} />}
                    onClick={onNextClick}
                    aria-label="Mes siguiente"
                    className="p-2"
                />
            </div>

            <div className="flex-1 flex justify-end w-full sm:w-auto">
                <Button
                    icon={<CalendarPlus size={18} />}
                    iconPosition="left"
                    onClick={onAddEventClick}
                    className="w-full sm:w-auto"
                >
                    Agendar sesión
                </Button>
            </div>
        </div>
    );
};

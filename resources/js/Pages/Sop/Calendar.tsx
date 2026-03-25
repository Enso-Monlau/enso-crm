import React, { useState } from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { PageHeader } from '../../Components/shared/PageHeader';
import { CalendarToolbar } from '../../Components/shared/CalendarToolbar';
import { CalendarMonthGrid, DayData } from '../../Components/modules/Calendar';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Props {
    days: DayData[];
    currentDateLabel: string; // ej: "Junio 2025"
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Calendar({ days, currentDateLabel }: Props) {
    const [viewMode, setViewMode] = useState('mes');

    const handleDayClick = (date: string) => {
        // TODO: abrir detalle del día o modal de evento
        console.log('Día seleccionado:', date);
    };

    const handleTodayClick = () => {
        // TODO: navegar al mes actual (Inertia.get con fecha de hoy)
    };

    const handlePrevClick = () => {
        // TODO: navegar al mes anterior (Inertia.get con mes - 1)
    };

    const handleNextClick = () => {
        // TODO: navegar al mes siguiente (Inertia.get con mes + 1)
    };

    const handleAddEvent = () => {
        // TODO: abrir modal / navegar a formulario de nueva sesión
    };

    return (
        <MainLayout>
            <PageHeader
                title="Calendario"
                description="Gestión de sesiones y citas del equipo SOP"
            />

            <div className="flex flex-col gap-4">

                <CalendarToolbar
                    currentDateLabel={currentDateLabel}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    onTodayClick={handleTodayClick}
                    onPrevClick={handlePrevClick}
                    onNextClick={handleNextClick}
                    onAddEventClick={handleAddEvent}
                />

                <CalendarMonthGrid
                    days={days}
                    onDayClick={handleDayClick}
                />

            </div>
        </MainLayout>
    );
}
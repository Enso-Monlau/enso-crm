import React, { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { CalendarToolbar } from '@/Components/shared/CalendarToolbar';
import { CalendarMonthGrid, DayData } from '@/Components/modules/Calendar';
import { AppointmentSlideOver, AppointmentSlideOverData } from '@/Components/modules/AppointmentsSlideOver';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { router } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────
interface Props {
    days: DayData[];
    currentDateLabel: string;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Calendar({ days, currentDateLabel }: Props) {
    const [viewMode, setViewMode] = useState('mes');

    // AppointmentSlideOver state
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<AppointmentSlideOverData | undefined>(undefined);

    const handleDayClick = (date: string) => {
        // Abrir SlideOver vacío para crear cita en esa fecha
        setSelectedAppointment({
            title: '',
            startDate: date,
            startTime: '09:00',
            endDate: date,
            endTime: '10:00',
            attendees: [],
        });
        setSlideOverOpen(true);
    };

    const handleTodayClick = () => {
        router.get('/sop/calendar', { date: new Date().toISOString().slice(0, 10) }, {
            preserveState: true,
            replace: true,
        });
    };

    const handlePrevClick = () => {
        // TODO: navegar al mes anterior
    };

    const handleNextClick = () => {
        // TODO: navegar al mes siguiente
    };

    const handleAddEvent = () => {
        setSelectedAppointment(undefined); // nuevo, sin datos
        setSlideOverOpen(true);
    };

    const handleSaveAppointment = (data: AppointmentSlideOverData) => {
        if (data.id) {
            router.put(`/api/appointments/${data.id}`, data as any, {
                preserveState: true,
                onSuccess: () => setSlideOverOpen(false),
            });
        } else {
            router.post('/api/appointments', data as any, {
                preserveState: true,
                onSuccess: () => setSlideOverOpen(false),
            });
        }
    };

    const handleDeleteAppointment = (id: string) => {
        router.delete(`/api/appointments/${id}`, {
            preserveState: true,
            onSuccess: () => setSlideOverOpen(false),
        });
    };

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        return res.json();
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

            {/* AppointmentSlideOver */}
            <AppointmentSlideOver
                isOpen={slideOverOpen}
                onClose={() => setSlideOverOpen(false)}
                appointment={selectedAppointment}
                loadUsers={loadUsers}
                onSave={handleSaveAppointment}
                onDelete={selectedAppointment?.id ? handleDeleteAppointment : undefined}
            />
        </MainLayout>
    );
}
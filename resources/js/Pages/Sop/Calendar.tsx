import { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { CalendarToolbar } from '@/Components/shared/CalendarToolbar';
import { CalendarMonthGrid, DayData } from '@/Components/modules/Calendar';
import { AppointmentSlideOver, AppointmentSlideOverData } from '@/Components/modules/AppointmentsSlideOver';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { router } from '@inertiajs/react';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────
interface Props {
    days: DayData[];
    currentDateLabel: string;
    currentMonth: number;   // 1–12
    currentYear: number;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Calendar({ days, currentDateLabel, currentMonth, currentYear }: Props) {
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

    const navigate = (month: number, year: number) => {
        router.get('/sop/calendar', { month, year }, { preserveState: false, replace: true });
    };

    const handleTodayClick = () => {
        const now = new Date();
        navigate(now.getMonth() + 1, now.getFullYear());
    };

    const handlePrevClick = () => {
        const month = currentMonth === 1 ? 12 : currentMonth - 1;
        const year  = currentMonth === 1 ? currentYear - 1 : currentYear;
        navigate(month, year);
    };

    const handleNextClick = () => {
        const month = currentMonth === 12 ? 1 : currentMonth + 1;
        const year  = currentMonth === 12 ? currentYear + 1 : currentYear;
        navigate(month, year);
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
            <Head title="Calendar" />
        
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
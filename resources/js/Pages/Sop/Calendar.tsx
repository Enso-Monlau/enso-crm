import { useState, useEffect } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { CalendarToolbar } from '@/Components/shared/CalendarToolbar';
import { CalendarMonthGrid, DayData } from '@/Components/modules/Calendar';
import { CalendarEvent } from '@/Components/shared/CalendarDay';
import { AppointmentSlideOver, AppointmentSlideOverData } from '@/Components/modules/AppointmentsSlideOver';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { router, Head, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import { toast } from '@/lib/toast';

interface Props {
    days: DayData[];
    currentDateLabel: string;
    currentMonth: number;
    currentYear: number;
}

export default function Calendar({ days, currentDateLabel, currentMonth, currentYear }: Props) {
    const { props } = usePage<PageProps>();
    const userId = props.auth?.user?.id;

    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<AppointmentSlideOverData | undefined>(undefined);

    // Refresca los días cuando el familiar aprueba o rechaza una sesión
    useEffect(() => {
        if (!window.Echo || !userId) return;

        const channel = window.Echo.private(`notifications.user.${userId}`);
        const handler = () => router.reload({ only: ['days'] });

        channel.listen('.AppointmentUpdated', handler);
        return () => {
            channel.stopListening('.AppointmentUpdated', handler);
        };
    }, [userId]);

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
        setSelectedAppointment(undefined);
        setSlideOverOpen(true);
    };

    const handleDayClick = (date: string) => {
        setSelectedAppointment({
            title:       '',
            startDate:   date,
            startTime:   '09:00',
            endDate:     date,
            endTime:     '10:00',
            attendees:   [],
            isOnline:    false,
            location:    '',
            meetingLink: '',
        });
        setSlideOverOpen(true);
    };

    const handleEventClick = (event: CalendarEvent) => {
        if (event.type !== 'appointment') return;
        setSelectedAppointment({
            id:              String(event.id),
            title:           event.label,
            startDate:       event.startDate     ?? '',
            startTime:       event.startTime     ?? '',
            endDate:         event.endDate       ?? '',
            endTime:         event.endTime       ?? '',
            attendees:       event.attendees     ?? [],
            isOnline:        event.isOnline      ?? false,
            location:        event.location      ?? '',
            meetingLink:     event.meetingLink   ?? '',
            status:          event.status        as AppointmentSlideOverData['status'],
            rejectedByFamily: event.rejectedByFamily,
        });
        setSlideOverOpen(true);
    };

    const handleSaveAppointment = async (data: AppointmentSlideOverData) => {
        try {
            if (data.id) {
                await window.axios.put(`/api/appointments/${data.id}`, data);
                toast.success('Cita actualizada');
            } else {
                await window.axios.post('/api/appointments', data);
                toast.success('Cita creada');
            }
            setSlideOverOpen(false);
            router.reload({ only: ['days'] });
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'No se pudo guardar la cita');
        }
    };

    const handleDeleteAppointment = (id: string) => {
        toast.confirmDelete('¿Eliminar esta cita?', async () => {
            try {
                await window.axios.delete(`/api/appointments/${id}`);
                setSlideOverOpen(false);
                toast.success('Cita eliminada');
                router.reload({ only: ['days'] });
            } catch (e: any) {
                toast.error(e?.response?.data?.message ?? 'No se pudo eliminar la cita');
            }
        });
    };

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    return (
        <MainLayout>
            <Head title="Calendario" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Calendario"
                    description="Gestión de sesiones, citas y seguimiento del equipo SOP"
                />

                <div className="flex flex-col gap-4">
                    <CalendarToolbar
                        currentDateLabel={currentDateLabel}
                        onTodayClick={handleTodayClick}
                        onPrevClick={handlePrevClick}
                        onNextClick={handleNextClick}
                        onAddEventClick={handleAddEvent}
                    />

                    <CalendarMonthGrid
                        days={days}
                        onDayClick={handleDayClick}
                        onEventClick={handleEventClick}
                    />
                </div>
            </div>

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
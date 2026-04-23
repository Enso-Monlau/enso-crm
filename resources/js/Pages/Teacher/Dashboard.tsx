import React from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { SuggestionsBox } from '@/Components/modules/SuggestionsBox';
import { TodayInClassTable } from '@/Components/modules/TodayInClassTable';
import { ClipboardList, MessageSquare, Users, BookOpen } from 'lucide-react';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type AlertLevel = 'error' | 'warning' | 'success';

interface ClassStudent {
    id: number;
    name: string;
    email: string;
    group: string;
    level: AlertLevel;
    href: string;
}

interface Props {
    todayStudents: ClassStudent[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function TeacherDashboard({ todayStudents }: Props) {

    const handleSuggestion = (data: { subject: string; description: string }) => {
        // TODO: conectar con back-end
        console.log('Sugerencia enviada:', data);
    };

    return (
        <MainLayout>
            <Head title="Dashboard" />
            
            <PageHeader
                title="Panel del profesor"
                description="Resumen de tu clase de hoy"
            />

            <div className="flex flex-col gap-6">

                {/* Fila superior: tabla de clase + quick actions */}
                <div className="flex flex-col lg:flex-row gap-6 items-start">

                    <div className="flex-1 min-w-0">
                        <TodayInClassTable
                            students={todayStudents}
                            viewAllHref="/teacher/students"
                        />
                    </div>

                    <DashboardQuickActions title="Acciones rápidas">
                        <QuickActionButton
                            title="Ver mi clase"
                            icon={<Users size={18} />}
                            theme="brand"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Actividades"
                            icon={<BookOpen size={18} />}
                            theme="success"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Observaciones"
                            icon={<ClipboardList size={18} />}
                            theme="warning"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Mensajes"
                            icon={<MessageSquare size={18} />}
                            theme="brand"
                            onClick={() => {/* TODO: navigate */}}
                        />
                    </DashboardQuickActions>

                </div>

                {/* Fila inferior: formulario de sugerencias */}
                <SuggestionsBox onSubmit={handleSuggestion} />

            </div>
        </MainLayout>
    );
}
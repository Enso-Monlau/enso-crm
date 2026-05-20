import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import { CalendarPlus, BookOpen, Users, MessageCircleHeart, MessageSquare, GraduationCap } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { SopActiveCasesPanel, SopActiveCase } from '@/Components/modules/SopActiveCasesPanel';
import { PendingCollectionsPanel, PendingStudent } from '@/Components/modules/PendingCollectionsPanel';

type DashView = 'chats' | 'alumnos';

interface Props {
    activeCases: SopActiveCase[];
    pendingStudents: PendingStudent[];
}

export default function SopDashboard({ activeCases, pendingStudents }: Props) {
    const [view, setView] = useState<DashView>('chats');

    return (
        <MainLayout>
            <Head title="Panel de Orientación" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Panel SOP"
                    description="Seguimiento y orientación del alumnado"
                />

                <div className="flex flex-col gap-8">

                    <div className="flex flex-col lg:flex-row gap-8 items-start">

                        <div className="flex-1 min-w-0 w-full flex flex-col gap-4">

                            {/* Selector dual */}
                            <div className="flex gap-1 p-1 bg-bg-app rounded-xl border border-border-line w-fit">
                                <button
                                    onClick={() => setView('chats')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-sans transition-colors ${
                                        view === 'chats'
                                            ? 'bg-bg-card text-text-main shadow-sm'
                                            : 'text-text-muted hover:text-text-main'
                                    }`}
                                >
                                    <MessageSquare size={16} />
                                    Chats pendientes
                                </button>
                                <button
                                    onClick={() => setView('alumnos')}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold font-sans transition-colors ${
                                        view === 'alumnos'
                                            ? 'bg-bg-card text-text-main shadow-sm'
                                            : 'text-text-muted hover:text-text-main'
                                    }`}
                                >
                                    <GraduationCap size={16} />
                                    Mis alumnos
                                </button>
                            </div>

                            {view === 'chats' ? (
                                <SopActiveCasesPanel
                                    cases={activeCases}
                                    viewAllHref="/sop/chat"
                                />
                            ) : (
                                <PendingCollectionsPanel
                                    students={pendingStudents}
                                    viewAllHref="/sop/cases/students"
                                />
                            )}
                        </div>

                        <div className="w-full lg:w-80 shrink-0">
                            <DashboardQuickActions title="Acciones rápidas">
                                <QuickActionButton
                                    title="Chat de orientación"
                                    icon={<MessageCircleHeart size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/sop/chat')}
                                />
                                <QuickActionButton
                                    title="Ver alumnado"
                                    icon={<Users size={20} />}
                                    theme="success"
                                    onClick={() => router.get('/sop/cases/students')}
                                />
                                <QuickActionButton
                                    title="Agendar cita"
                                    icon={<CalendarPlus size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/sop/calendar')}
                                />
                                <QuickActionButton
                                    title="Ver grupos"
                                    icon={<Users size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/sop/cases/groups')}
                                />
                                <QuickActionButton
                                    title="Colecciones"
                                    icon={<BookOpen size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/sop/collections')}
                                />
                            </DashboardQuickActions>
                        </div>

                    </div>

                </div>
            </div>
        </MainLayout>
    );
}

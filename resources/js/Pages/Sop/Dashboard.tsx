import React from 'react';
import { router, Head } from '@inertiajs/react';
import { CalendarPlus, BookOpen, Users, MessageCircleHeart } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { SopActiveCasesPanel, SopActiveCase } from '@/Components/modules/SopActiveCasesPanel';

interface Props {
    activeCases: SopActiveCase[];
}

export default function SopDashboard({ activeCases }: Props) {
    return (
        <MainLayout>
            <Head title="Panel de Orientación" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Panel SOP"
                    description="Seguimiento y orientación del alumnado"
                />

                <div className="flex flex-col gap-8">

                    {/* Fila superior: casos activos + quick actions */}
                    <div className="flex flex-col lg:flex-row gap-8 items-start">

                        <div className="flex-1 min-w-0 w-full">
                            <SopActiveCasesPanel
                                cases={activeCases}
                                viewAllHref="/sop/chat"
                            />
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
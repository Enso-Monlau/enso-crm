import React from 'react';
import { router, Head } from '@inertiajs/react';
import { Users, BookOpen, ClipboardList, Gamepad2 } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { PendingCollectionsPanel, PendingStudent } from '@/Components/modules/PendingCollectionsPanel';

interface Props {
    pendingStudents: PendingStudent[];
}

export default function TeacherDashboard({ pendingStudents }: Props) {
    return (
        <MainLayout>
            <Head title="Panel del Profesor" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col ">
                <PageHeader
                    title="Panel del profesor"
                    description="Estado de las colecciones y progreso de tus alumnos"
                />

                <div className="flex flex-col gap-8">

                    {/* Fila superior: panel de colecciones + quick actions */}
                    <div className="flex flex-col lg:flex-row items-start gap-8">

                        <div className="flex-1 min-w-0 w-full">
                            <PendingCollectionsPanel
                                students={pendingStudents}
                                viewAllHref="/teacher/students"
                            />
                        </div>

                        <div className="w-full lg:w-80 shrink-0">
                            <DashboardQuickActions title="Acciones rápidas">
                                <QuickActionButton
                                    title="Mis clases"
                                    icon={<Users size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/teacher/classes')}
                                />
                                <QuickActionButton
                                    title="Mis alumnos"
                                    icon={<ClipboardList size={20} />}
                                    theme="success"
                                    onClick={() => router.get('/teacher/students')}
                                />
                                <QuickActionButton
                                    title="Colecciones"
                                    icon={<BookOpen size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/teacher/collections')}
                                />
                                <QuickActionButton
                                    title="Catálogo de juegos"
                                    icon={<Gamepad2 size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/teacher/exercises')}
                                />
                            </DashboardQuickActions>
                        </div>

                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
import React from 'react';
import { router, Head } from '@inertiajs/react';
import { Users, MessageCircleHeart, ShieldAlert, BookOpen, Gamepad2, UserCheck } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { KpiCard } from '@/Components/shared/KpiCard';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';
import { AdminRequestsPanel, AdminRequest } from '@/Components/modules/AdminRequestsPanel';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Stats {
    students: number;
    teachers: number;
    sops: number;
    tutors: number;
}

interface Props {
    stats: Stats;
    pendingAdminRequests: number;
    adminRequests: AdminRequest[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function AdminDashboard({
    stats,
    pendingAdminRequests,
    adminRequests,
}: Props) {
    return (
        <MainLayout>
            <Head title="Panel de Administración" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Panel de administración"
                    description="Visión global y gestión del sistema ensō"
                />

                <div className="flex flex-col gap-8">

                    {/* Fila superior: KPIs (4 columnas en escritorio) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiCard
                            title="Alumnos"
                            value={stats.students}
                            icon={<Users size={20} />}
                            theme="brand"
                        />
                        <KpiCard
                            title="Docentes"
                            value={stats.teachers}
                            icon={<Users size={20} />}
                            theme="success"
                        />
                        <KpiCard
                            title="Orientadores SOP"
                            value={stats.sops}
                            icon={<MessageCircleHeart size={20} />}
                            theme="warning"
                        />
                        <KpiCard
                            title="Tutores legales"
                            value={stats.tutors}
                            icon={<UserCheck size={20} />}
                            theme="brand"
                        />
                    </div>

                    {/* Fila inferior: Tabla de requests a la izquierda, Acciones a la derecha */}
                    <div className="flex flex-col lg:flex-row gap-8 items-start">
                        
                        {/* Panel de solicitudes (Ocupa el espacio restante) */}
                        <div className="flex-1 min-w-0 w-full">
                            <AdminRequestsPanel
                                requests={adminRequests}
                            />
                        </div>

                        {/* Acciones rápidas (Ancho fijo en escritorio) */}
                        <div className="w-full lg:w-80 shrink-0">
                            <DashboardQuickActions title="Acciones rápidas">
                                <QuickActionButton
                                    title="Crear usuario"
                                    icon={<Users size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/admin/users/create')}
                                />
                                <QuickActionButton
                                    title="Gestionar grupos"
                                    icon={<ShieldAlert size={20} />}
                                    theme="success"
                                    onClick={() => router.get('/admin/groups')}
                                />
                                <QuickActionButton
                                    title="Colecciones"
                                    icon={<BookOpen size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/admin/collections')}
                                />
                                <QuickActionButton
                                    title="Catálogo de juegos"
                                    icon={<Gamepad2 size={20} />}
                                    theme="brand"
                                    onClick={() => router.get('/admin/exercises')}
                                />
                                <QuickActionButton
                                    title="Gestionar usuarios"
                                    icon={<Users size={20} />}
                                    theme="warning"
                                    onClick={() => router.get('/admin/users')}
                                />
                            </DashboardQuickActions>
                        </div>

                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
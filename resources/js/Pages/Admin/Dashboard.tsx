import React from 'react';
import { router, Head } from '@inertiajs/react';
import { Users, MessageCircleHeart, Inbox, Users2, ShieldCheck, UserCheck } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { KpiCard } from '@/Components/shared/KpiCard';
import { DashboardQuickActions } from '@/Components/modules/DashboardQuickActions';
import { QuickActionButton } from '@/Components/shared/QuickActionButton';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Stats {
    students: number;
    teachers: number;
    sops: number;
    family: number;
}

interface Props {
    stats: Stats;
    pendingAdminRequests: number;
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function AdminDashboard({ stats, pendingAdminRequests }: Props) {
    return (
        <MainLayout>
            <Head title="Panel de Administración" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col">
                <PageHeader
                    title="Panel de administración"
                    description="Visión global y gestión del sistema ensō"
                />

                <div className="flex gap-8 w-full">

                    <div className="grid grid-cols-2 gap-4 w-full">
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
                            title="Familiares legales"
                            value={stats.family}
                            icon={<UserCheck size={20} />}
                            theme="brand"
                        />
                    </div>

                    <div className="w-full lg:w-80">
                        <DashboardQuickActions title="Acciones rápidas">
                            <QuickActionButton
                                title="Crear usuario"
                                icon={<Users size={20} />}
                                theme="brand"
                                onClick={() => router.get('/admin/users/create')}
                            />
                            <QuickActionButton
                                title="Gestionar grupos"
                                icon={<Users2 size={20} />}
                                theme="success"
                                onClick={() => router.get('/admin/groups')}
                            />
                            <QuickActionButton
                                title="Gestionar roles"
                                icon={<ShieldCheck size={20} />}
                                theme="warning"
                                onClick={() => router.get('/admin/roles')}
                            />
                            <QuickActionButton
                                title={`Solicitudes${pendingAdminRequests > 0 ? ` (${pendingAdminRequests})` : ''}`}
                                icon={<Inbox size={20} />}
                                theme="brand"
                                onClick={() => router.get('/admin/requests')}
                            />
                        </DashboardQuickActions>
                    </div>

                </div>
            </div>
        </MainLayout>
    );
}
import React from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { PageHeader } from '../../Components/shared/PageHeader';
import { KpiCard } from '../../Components/shared/KpiCard';
import { DashboardQuickActions } from '../../Components/modules/DashboardQuickActions';
import { QuickActionButton } from '../../Components/shared/QuickActionButton';
import { SystemLogsPanel } from '../../Components/modules/SystemLogsPanel';
import { Users, Gamepad2, ShieldAlert, Activity } from 'lucide-react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface LogLine {
    message: string;
    timestamp: string;
    level: 'info' | 'warning' | 'error';
}

interface Props {
    totalUsers: number;
    totalGames: number;
    activeAlerts: number;
    systemStatus: string;
    logs: LogLine[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function AdminDashboard({
    totalUsers,
    totalGames,
    activeAlerts,
    systemStatus,
    logs,
}: Props) {
    return (
        <MainLayout>
            <PageHeader
                title="Panel de administración"
                description="Visión global del sistema ensō"
            />

            <div className="flex flex-col lg:flex-row gap-6 items-start">

                {/* Columna izquierda: KPIs */}
                <div className="flex flex-col gap-4 shrink-0">
                    <KpiCard
                        title="Usuarios totales"
                        value={totalUsers}
                        icon={<Users size={20} />}
                        theme="brand"
                    />
                    <KpiCard
                        title="Juegos activos"
                        value={totalGames}
                        icon={<Gamepad2 size={20} />}
                        theme="success"
                    />
                    <KpiCard
                        title="Alertas activas"
                        value={activeAlerts}
                        icon={<ShieldAlert size={20} />}
                        theme="error"
                    />
                    <KpiCard
                        title="Estado del sistema"
                        value={systemStatus}
                        icon={<Activity size={20} />}
                        theme="warning"
                    />
                </div>

                {/* Columna central: Quick Actions */}
                <DashboardQuickActions title="Acciones rápidas">
                    <QuickActionButton
                        title="Crear usuario"
                        icon={<Users size={18} />}
                        theme="brand"
                        onClick={() => {/* TODO: navigate */}}
                    />
                    <QuickActionButton
                        title="Añadir juego"
                        icon={<Gamepad2 size={18} />}
                        theme="success"
                        onClick={() => {/* TODO: navigate */}}
                    />
                    <QuickActionButton
                        title="Ver alertas"
                        icon={<ShieldAlert size={18} />}
                        theme="error"
                        onClick={() => {/* TODO: navigate */}}
                    />
                </DashboardQuickActions>

                {/* Columna derecha: System Logs */}
                <div className="flex-1 min-w-0">
                    <SystemLogsPanel logs={logs} />
                </div>

            </div>
        </MainLayout>
    );
}
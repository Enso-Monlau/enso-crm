import React from 'react';
import MainLayout from '../../Layouts/MainLayout';
import { PageHeader } from '../../Components/shared/PageHeader';
import { DashboardQuickActions } from '../../Components/modules/DashboardQuickActions';
import { QuickActionButton } from '../../Components/shared/QuickActionButton';
import { SuggestionsBox } from '../../Components/modules/SuggestionsBox';
import { RiskAlertsTable } from '../../Components/modules/RiskAlertsTable';
import { UserPlus, CalendarPlus, FileText, Users } from 'lucide-react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type AlertLevel = 'error' | 'warning' | 'success';

interface RiskAlert {
    id: number;
    name: string;
    email: string;
    level: AlertLevel;
    href: string;
}

interface Props {
    riskAlerts: RiskAlert[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function SopDashboard({ riskAlerts }: Props) {

    const handleSuggestion = (data: { subject: string; description: string }) => {
        // TODO: conectar con back-end
        console.log('Sugerencia enviada:', data);
    };

    return (
        <MainLayout>
            <PageHeader
                title="Panel SOP"
                description="Seguimiento y orientación del alumnado"
            />

            <div className="flex flex-col gap-6">

                {/* Fila superior: tabla de alertas + quick actions */}
                <div className="flex flex-col lg:flex-row gap-6 items-start">

                    <div className="flex-1 min-w-0">
                        <RiskAlertsTable
                            alerts={riskAlerts}
                            viewAllHref="/sop/students"
                        />
                    </div>

                    <DashboardQuickActions title="Acciones rápidas">
                        <QuickActionButton
                            title="Nuevo seguimiento"
                            icon={<UserPlus size={18} />}
                            theme="brand"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Agendar cita"
                            icon={<CalendarPlus size={18} />}
                            theme="success"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Generar informe"
                            icon={<FileText size={18} />}
                            theme="warning"
                            onClick={() => {/* TODO: navigate */}}
                        />
                        <QuickActionButton
                            title="Ver alumnado"
                            icon={<Users size={18} />}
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
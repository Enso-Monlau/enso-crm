import React from 'react';
import { router, Head } from '@inertiajs/react';
import { Share2, AlertTriangle, Check, X, MessageCircle, Calendar, Layers } from 'lucide-react';
import { toast } from '@/lib/toast';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Badge } from '@/Components/ui/Badge';
import { Pagination } from '@/Components/shared/Pagination';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/Components/ui/Table';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Referral {
    id: string;
    teacherName: string;
    studentName: string;
    studentId: string;
    type: 'chat' | 'appointment' | 'general';
    urgency: 'normal' | 'high';
    reason: string;
    status: 'pending' | 'resolved' | 'dismissed';
    createdAt: string;
}

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    referrals: Referral[];
    pagination: PaginationMeta;
    filters: { status: string };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const typeIcon = (type: Referral['type']) => {
    if (type === 'chat')        return <MessageCircle size={14} className="shrink-0 text-brand-primary" />;
    if (type === 'appointment') return <Calendar      size={14} className="shrink-0 text-state-warning"  />;
    return                             <Layers        size={14} className="shrink-0 text-text-muted"     />;
};

const typeLabel  = (t: Referral['type'])   => ({ chat: 'Chat', appointment: 'Cita', general: 'General' }[t]);
const statusMeta = (s: Referral['status']) => ({
    pending:   { label: 'Pendiente',   variant: 'yellow' as const },
    resolved:  { label: 'Resuelta',   variant: 'green'  as const },
    dismissed: { label: 'Desestimada', variant: 'gray'   as const },
}[s]);

const STATUS_FILTERS = [
    { key: 'all',       label: 'Todas'       },
    { key: 'pending',   label: 'Pendientes'  },
    { key: 'resolved',  label: 'Resueltas'   },
    { key: 'dismissed', label: 'Desestimadas'},
] as const;

// ─── Componente ───────────────────────────────────────────────────────────────

export default function Referrals({ referrals, pagination, filters }: Props) {
    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/cases/referrals', { ...filters, page: '1', ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <MainLayout>
            <Head title="Historial de derivaciones" />

            <PageHeader
                title="Historial de derivaciones"
                description="Registro de todas las derivaciones enviadas por el profesorado al equipo de Orientación"
            />

            <div className="flex flex-col gap-4">

                {/* Filtro de estado */}
                <div className="flex gap-1.5 flex-wrap">
                    {STATUS_FILTERS.map(f => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => applyFilter({ status: f.key })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-sans transition-colors ${
                                filters.status === f.key
                                    ? 'bg-brand-primary text-white'
                                    : 'bg-bg-card text-text-muted outline-1 -outline-offset-1 outline-border-line hover:text-text-main'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                {/* Tabla */}
                <div className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[22%]">Alumno</TableHead>
                                <TableHead className="w-[18%]">Profesor</TableHead>
                                <TableHead className="w-[10%]">Tipo</TableHead>
                                <TableHead className="w-[10%]">Urgencia</TableHead>
                                <TableHead className="w-[22%]">Motivo</TableHead>
                                <TableHead className="w-[10%]">Estado</TableHead>
                                <TableHead className="w-[13%] text-right">Fecha</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {referrals.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="py-12 text-center text-text-muted text-sm italic font-sans">
                                        No hay derivaciones con el filtro seleccionado
                                    </TableCell>
                                </TableRow>
                            ) : referrals.map(ref => {
                                const sm = statusMeta(ref.status);
                                return (
                                    <TableRow key={ref.id} className={ref.urgency === 'high' && ref.status === 'pending' ? 'bg-state-error-subtle/10' : ''}>

                                        {/* Alumno */}
                                        <TableCell>
                                            <div className="flex items-center gap-1.5">
                                                {ref.urgency === 'high' && ref.status === 'pending' && (
                                                    <AlertTriangle size={13} className="text-state-error shrink-0" />
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => router.get(`/sop/students/${ref.studentId}/report`)}
                                                    className="text-sm font-semibold text-text-main font-sans hover:text-brand-primary transition-colors text-left"
                                                >
                                                    {ref.studentName}
                                                </button>
                                            </div>
                                        </TableCell>

                                        {/* Profesor */}
                                        <TableCell className="text-text-body text-sm font-sans">
                                            {ref.teacherName}
                                        </TableCell>

                                        {/* Tipo */}
                                        <TableCell>
                                            <div className="flex items-center gap-1.5">
                                                {typeIcon(ref.type)}
                                                <span className="text-xs text-text-muted font-sans">{typeLabel(ref.type)}</span>
                                            </div>
                                        </TableCell>

                                        {/* Urgencia */}
                                        <TableCell>
                                            <Badge
                                                label={ref.urgency === 'high' ? 'Alta' : 'Normal'}
                                                variant={ref.urgency === 'high' ? 'red' : 'gray'}
                                            />
                                        </TableCell>

                                        {/* Motivo */}
                                        <TableCell>
                                            <p className="text-xs text-text-body font-sans line-clamp-2 max-w-xs" title={ref.reason}>
                                                {ref.reason}
                                            </p>
                                        </TableCell>

                                        {/* Estado */}
                                        <TableCell>
                                            <Badge label={sm.label} variant={sm.variant} withDot />
                                        </TableCell>

                                        {/* Fecha + acciones para pendientes */}
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <span className="text-xs text-text-muted font-sans mr-1">{ref.createdAt}</span>
                                                {ref.status === 'pending' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(`/sop/referrals/${ref.id}/resolve`, {}, { onSuccess: () => toast.success('Derivación resuelta') })}
                                                            className="p-1.5 rounded-lg text-state-success hover:bg-state-success-subtle transition-colors"
                                                            title="Resolver"
                                                        >
                                                            <Check size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(`/sop/referrals/${ref.id}/dismiss`, {}, { onSuccess: () => toast.info('Derivación desestimada') })}
                                                            className="p-1.5 rounded-lg text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors"
                                                            title="Desestimar"
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>

                    <div className="border-t border-border-line">
                        <Pagination
                            currentPage={pagination.currentPage}
                            totalItems={pagination.totalItems}
                            pageSize={pagination.pageSize}
                            onPageChange={(page) => applyFilter({ page: String(page) })}
                        />
                    </div>
                </div>

            </div>
        </MainLayout>
    );
}

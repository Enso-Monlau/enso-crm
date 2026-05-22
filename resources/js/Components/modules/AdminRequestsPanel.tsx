import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Check, X, Inbox, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { toast } from '@/lib/toast';
import { Badge } from '../ui/Badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '../ui/Table';

const PAGE_SIZE = 8;

const TYPE_LABELS: Record<string, string> = {
    suggestion:  'Sugerencia',
    create_user: 'Crear usuario',
    modify_role: 'Cambio de rol',
    other:       'Otro',
};

export interface AdminRequest {
    id: string;
    type: string;
    subject: string;
    body: string;
    status: 'pending' | 'resolved' | 'dismissed';
    senderName: string;
    senderRole: string;
    createdAt: string;
}

interface AdminRequestsPanelProps {
    requests: AdminRequest[];
    className?: string;
}

export const AdminRequestsPanel: React.FC<AdminRequestsPanelProps> = ({ requests, className = '' }) => {
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [page, setPage] = useState(1);

    const pending     = requests.filter(r => r.status === 'pending');
    const totalPages  = Math.max(1, Math.ceil(requests.length / PAGE_SIZE));
    const paged       = requests.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const from        = requests.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const to          = Math.min(page * PAGE_SIZE, requests.length);

    const goTo = (p: number) => {
        setPage(p);
        setExpandedId(null);
    };

    const toggleExpand = (id: string) =>
        setExpandedId(prev => (prev === id ? null : id));

    const updateStatus = (id: string, status: 'resolved' | 'dismissed') => {
        router.patch(`/api/admin-requests/${id}/status`, { status }, {
            preserveState: true,
            only: ['requests'],
            onSuccess: () => status === 'resolved'
                ? toast.success('Solicitud marcada como resuelta')
                : toast.info('Solicitud descartada'),
        });
    };

    const statusBadge = (status: AdminRequest['status']) => {
        switch (status) {
            case 'pending':   return <Badge label="Pendiente"  variant="yellow" withDot />;
            case 'resolved':  return <Badge label="Resuelta"   variant="green"  withDot />;
            case 'dismissed': return <Badge label="Descartada" variant="gray"   withDot />;
        }
    };

    return (
        <div className={`w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-2xl overflow-hidden shadow-sm flex flex-col ${className}`}>

            {/* ── Cabecera ── */}
            <div className="px-6 py-5 border-b border-border-line flex items-center justify-between bg-bg-card">
                <div>
                    <p className="text-sm text-text-muted font-sans mt-0.5">
                        Gestión de peticiones del equipo docente y orientación.
                    </p>
                </div>
                {pending.length > 0 && (
                    <span className="text-xs font-bold bg-state-warning-subtle text-state-warning px-3 py-1 rounded-full font-sans">
                        {pending.length} pendiente{pending.length !== 1 ? 's' : ''}
                    </span>
                )}
            </div>

            {/* ── Estado vacío ── */}
            {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 gap-3 bg-bg-app flex-1">
                    <div className="bg-brand-surface p-4 rounded-full text-brand-primary">
                        <Inbox size={32} />
                    </div>
                    <p className="text-base font-semibold text-text-main font-sans">Bandeja limpia</p>
                    <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                        No hay solicitudes pendientes de revisar en este momento.
                    </p>
                </div>
            ) : (
                <>
                    {/* ── Tabla ── */}
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <tr>
                                    <TableHead className="w-2/5 px-6">Asunto</TableHead>
                                    <TableHead className="w-1/6">Tipo</TableHead>
                                    <TableHead className="w-1/6">Enviado por</TableHead>
                                    <TableHead className="w-1/6">Estado</TableHead>
                                    <TableHead className="w-[10%] px-6" />
                                </tr>
                            </TableHeader>
                            <TableBody>
                                {paged.map(req => {
                                    const isExpanded = expandedId === req.id;
                                    return (
                                        <TableRow
                                            key={req.id}
                                            className="hover:bg-bg-app transition-colors cursor-pointer select-none"
                                            onClick={() => toggleExpand(req.id)}
                                        >
                                            {/* Asunto + cuerpo expandible */}
                                            <TableCell className="px-6 align-top">
                                                <div className="flex items-start gap-2">
                                                    <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                                                        <span className="font-semibold text-text-main text-sm font-sans">
                                                            {req.subject}
                                                        </span>
                                                        {!isExpanded && (
                                                            <span className="text-text-muted text-xs truncate max-w-xs font-sans">
                                                                {req.body.length > 80
                                                                    ? req.body.slice(0, 80) + '…'
                                                                    : req.body}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="shrink-0 mt-0.5 text-text-muted transition-transform duration-150">
                                                        {isExpanded
                                                            ? <ChevronUp size={14} />
                                                            : <ChevronDown size={14} />}
                                                    </span>
                                                </div>

                                                {isExpanded && (
                                                    <div className="mt-2 pt-2 border-t border-border-line">
                                                        <p className="text-sm text-text-body font-sans whitespace-pre-wrap leading-relaxed">
                                                            {req.body}
                                                        </p>
                                                        <div className="flex items-center gap-1 mt-2 text-xs text-text-muted font-sans">
                                                            <Clock size={11} />
                                                            {req.createdAt}
                                                        </div>
                                                    </div>
                                                )}
                                            </TableCell>

                                            <TableCell className="align-top">
                                                <span className="text-text-muted text-sm font-sans">
                                                    {TYPE_LABELS[req.type] ?? req.type}
                                                </span>
                                            </TableCell>

                                            <TableCell className="align-top">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-text-main text-sm font-sans">{req.senderName}</span>
                                                    <span className="text-text-muted text-xs font-sans">{req.senderRole}</span>
                                                </div>
                                            </TableCell>

                                            <TableCell className="align-top">
                                                {statusBadge(req.status)}
                                            </TableCell>

                                            {/* Acciones — stopPropagation para no disparar el toggle */}
                                            <TableCell
                                                className="text-right px-6 align-top"
                                                onClick={e => e.stopPropagation()}
                                            >
                                                {req.status === 'pending' && (
                                                    <div className="flex items-center gap-2 justify-end">
                                                        <button
                                                            type="button"
                                                            onClick={() => updateStatus(req.id, 'resolved')}
                                                            className="p-2 rounded-xl bg-bg-app outline-1 -outline-offset-1 outline-border-line hover:bg-state-success-subtle text-text-muted hover:text-state-success hover:outline-state-success/30 transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-state-success"
                                                            title="Marcar como resuelta"
                                                        >
                                                            <Check size={16} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateStatus(req.id, 'dismissed')}
                                                            className="p-2 rounded-xl bg-bg-app outline-1 -outline-offset-1 outline-border-line hover:bg-state-error-subtle text-text-muted hover:text-state-error hover:outline-state-error/30 transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-state-error"
                                                            title="Descartar"
                                                        >
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>

                    {/* ── Paginación ── */}
                    <div className="px-6 py-3 border-t border-border-line flex items-center justify-between bg-bg-card">
                        <span className="text-xs text-text-muted font-sans tabular-nums">
                            {requests.length === 1
                                ? '1 solicitud'
                                : `${from}–${to} de ${requests.length} solicitudes`}
                        </span>

                        {totalPages > 1 && (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => goTo(Math.max(1, page - 1))}
                                    disabled={page === 1}
                                    className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-bg-app disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <span className="text-xs font-semibold text-text-main font-sans tabular-nums min-w-16 text-center">
                                    {page} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => goTo(Math.min(totalPages, page + 1))}
                                    disabled={page === totalPages}
                                    className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-bg-app disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}

        </div>
    );
};

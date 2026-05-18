import React from 'react';
import { router } from '@inertiajs/react';
import { Check, X, Inbox } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '../ui/Table';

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
    const pending  = requests.filter(r => r.status === 'pending');

    const updateStatus = (id: string, status: 'resolved' | 'dismissed') => {
        router.patch(`/api/admin-requests/${id}/status`, { status }, {
            preserveState: true,
            only: ['adminRequests'],
        });
    };

    const statusBadge = (status: AdminRequest['status']) => {
        switch (status) {
            case 'pending':   return <Badge label="Pendiente" variant="yellow" withDot />;
            case 'resolved':  return <Badge label="Resuelta" variant="green" withDot />;
            case 'dismissed': return <Badge label="Descartada" variant="gray" withDot />;
        }
    };

    return (
        <div className={`w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-2xl overflow-hidden shadow-sm flex flex-col ${className}`}>

            <div className="px-6 py-5 border-b border-border-line flex items-center justify-between bg-bg-card">
                <div>
                    <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
                        Solicitudes recibidas
                    </h2>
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

            {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 gap-3 bg-bg-app flex-1">
                    <div className="bg-brand-surface p-4 rounded-full text-brand-primary">
                        <Inbox size={32} />
                    </div>
                    <p className="text-base font-semibold text-text-main font-sans">
                        Bandeja limpia
                    </p>
                    <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                        No hay solicitudes pendientes de revisar en este momento.
                    </p>
                </div>
            ) : (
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
                            {requests.map(req => (
                                <TableRow key={req.id} className="hover:bg-bg-app transition-colors">
                                    <TableCell className="px-6">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-semibold text-text-main text-sm font-sans">
                                                {req.subject}
                                            </span>
                                            <span className="text-text-muted text-xs truncate max-w-xs font-sans">
                                                {req.body.length > 60 ? req.body.slice(0, 60) + '…' : req.body}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-text-muted text-sm font-sans">
                                            {TYPE_LABELS[req.type] ?? req.type}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-text-main text-sm font-sans">{req.senderName}</span>
                                            <span className="text-text-muted text-xs font-sans">{req.senderRole}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {statusBadge(req.status)}
                                    </TableCell>
                                    <TableCell className="text-right px-6">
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
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

        </div>
    );
};
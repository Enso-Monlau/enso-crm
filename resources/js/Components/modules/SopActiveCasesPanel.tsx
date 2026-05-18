import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Badge } from '../ui/Badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '../ui/Table';

export interface SopActiveCase {
    id: string;
    studentName: string;
    studentEmail: string;
    status: 'pending_tutor' | 'approved';
    lastMessage: string;
    lastMessageAt: string;
    href: string;
}

interface SopActiveCasesPanelProps {
    cases: SopActiveCase[];
    viewAllHref?: string;
    className?: string;
}

export const SopActiveCasesPanel: React.FC<SopActiveCasesPanelProps> = ({
    cases,
    viewAllHref = '/sop/chat',
    className = '',
}) => {
    const statusBadge = (status: SopActiveCase['status']) =>
        status === 'approved'
            ? <Badge label="Activo" variant="green" withDot />
            : <Badge label="Esperando tutor" variant="yellow" withDot />;

    return (
        <div className={`w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-2xl overflow-hidden shadow-sm flex flex-col ${className}`}>

            <div className="px-6 py-5 border-b border-border-line bg-bg-card flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
                        Casos activos
                    </h2>
                    <p className="text-sm text-text-muted font-sans mt-0.5">
                        Seguimiento y orientación de solicitudes recientes.
                    </p>
                </div>
                {cases.length > 0 && (
                    <span className="text-xs font-bold bg-brand-surface text-brand-primary px-3 py-1 rounded-full font-sans">
                        {cases.length} caso{cases.length !== 1 ? 's' : ''}
                    </span>
                )}
            </div>

            {cases.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 gap-3 bg-bg-app flex-1">
                    <div className="bg-state-success-subtle p-4 rounded-full text-state-success">
                        <CheckCircle2 size={32} />
                    </div>
                    <p className="text-base font-semibold text-text-main font-sans">
                        Sin casos activos
                    </p>
                    <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                        Actualmente no hay ninguna solicitud de orientación pendiente ni chats activos.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col flex-1">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <tr>
                                    <TableHead className="w-2/5 px-6">Alumno</TableHead>
                                    <TableHead className="w-1/4">Último mensaje</TableHead>
                                    <TableHead className="w-1/6">Estado</TableHead>
                                    <TableHead className="w-[10%] px-6" />
                                </tr>
                            </TableHeader>
                            <TableBody>
                                {cases.map(c => (
                                    <TableRow key={c.id} className="hover:bg-bg-app transition-colors">
                                        <TableCell className="px-6">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-semibold text-text-main text-sm font-sans">
                                                    {c.studentName}
                                                </span>
                                                <span className="text-text-muted text-xs font-sans">
                                                    {c.studentEmail}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-text-main text-sm truncate max-w-[180px] font-sans">
                                                    {c.lastMessage}
                                                </span>
                                                <span className="text-text-muted text-xs font-sans">
                                                    {c.lastMessageAt}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {statusBadge(c.status)}
                                        </TableCell>
                                        <TableCell className="text-right px-6">
                                            <Link
                                                href={c.href}
                                                className="inline-flex items-center justify-center p-2 rounded-lg text-text-muted hover:text-brand-primary hover:bg-brand-surface transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-primary"
                                                title={`Abrir chat con ${c.studentName}`}
                                            >
                                                <ArrowRight size={18} />
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>

                    <div className="px-6 py-4 border-t border-border-line flex justify-center bg-bg-card mt-auto">
                        <Link
                            href={viewAllHref}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:text-brand-primary/80 transition-colors"
                        >
                            Ver todos los chats <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
};
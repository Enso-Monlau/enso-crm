import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '../ui/Table';

export interface PendingStudent {
    id: string;
    name: string;
    group: string;
    pending: number;
    total: number;
    completionPct: number;
    href: string;
}

interface PendingCollectionsPanelProps {
    students: PendingStudent[];
    viewAllHref?: string;
    className?: string;
}

export const PendingCollectionsPanel: React.FC<PendingCollectionsPanelProps> = ({
    students,
    viewAllHref = '/teacher/students',
    className = '',
}) => {
    return (
        <div className={`w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-2xl overflow-hidden shadow-sm flex flex-col ${className}`}>

            <div className="px-6 py-5 border-b border-border-line bg-bg-card">
                <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
                    Colecciones pendientes
                </h2>
                <p className="text-sm text-text-muted font-sans mt-0.5">
                    Alumnos con juegos sin completar en las colecciones asignadas.
                </p>
            </div>

            {students.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-12 gap-3 bg-bg-app flex-1">
                    <div className="bg-state-success-subtle p-4 rounded-full text-state-success">
                        <CheckCircle2 size={32} />
                    </div>
                    <p className="text-base font-semibold text-text-main font-sans">
                        ¡Todo al día!
                    </p>
                    <p className="text-sm text-text-muted font-sans text-center max-w-sm">
                        Todos tus alumnos han completado los juegos de las colecciones asignadas.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col flex-1">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <tr>
                                    <TableHead className="w-2/5 px-6">Alumno</TableHead>
                                    <TableHead className="w-1/5">Grupo</TableHead>
                                    <TableHead className="w-1/4">Progreso</TableHead>
                                    <TableHead className="w-[10%] px-6" />
                                </tr>
                            </TableHeader>
                            <TableBody>
                                {students.map(student => (
                                    <TableRow key={student.id} className="hover:bg-bg-app transition-colors">
                                        <TableCell className="px-6">
                                            <span className="font-semibold text-text-main text-sm font-sans">
                                                {student.name}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-text-muted text-sm font-sans">{student.group}</span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1.5 min-w-[120px]">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs text-text-muted font-sans">
                                                        {student.pending} pendiente{student.pending !== 1 ? 's' : ''}
                                                    </span>
                                                    <span className="text-xs font-bold text-text-main font-sans">
                                                        {student.completionPct}%
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-bg-app overflow-hidden outline-1 -outline-offset-1 outline-border-line">
                                                    <div
                                                        className="h-full rounded-full bg-brand-primary transition-all duration-500 ease-out"
                                                        style={{ width: `${student.completionPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right px-6">
                                            <Link
                                                href={student.href}
                                                className="inline-flex items-center justify-center p-2 rounded-lg text-text-muted hover:text-brand-primary hover:bg-brand-surface transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-primary"
                                                title={`Ver detalles de ${student.name}`}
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
                            Ver todos los alumnos <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
};
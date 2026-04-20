import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Card } from '../ui/Card';
import {
    Table, TableHeader, TableHead,
    TableBody, TableRow, TableCell
} from '../ui/Table';

type AlertLevel = 'error' | 'warning' | 'success';

interface ClassStudent {
    id: number;
    name: string;
    email: string;
    group: string;
    level: AlertLevel;
    href: string;
}

interface TodayInClassTableProps {
    students: ClassStudent[];
    viewAllHref?: string;
    className?: string;
}

const alertDot: Record<AlertLevel, string> = {
    error:   'bg-state-error',
    warning: 'bg-state-warning',
    success: 'bg-state-success',
};

const alertBadge: Record<AlertLevel, string> = {
    error:   'bg-state-error-subtle',
    warning: 'bg-state-warning-subtle',
    success: 'bg-state-success-subtle',
};

export const TodayInClassTable: React.FC<TodayInClassTableProps> = ({
    students,
    viewAllHref = '#',
    className = '',
}) => {
    return (
        <Card noPadding className={`w-full overflow-hidden ${className}`}>

            {/* Cabecera */}
            <div className="px-6 py-5 border-b border-border-line shrink-0">
                <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
                    Hoy en clase
                </h2>
            </div>

            {/* Tabla */}
            <Table>
                <TableHeader>
                    <tr>
                        <TableHead className="w-2/5">Alumno</TableHead>
                        <TableHead className="w-1/5">Grupo</TableHead>
                        <TableHead className="w-1/5">Estado</TableHead>
                        <TableHead className="w-1/5" />
                    </tr>
                </TableHeader>
                <TableBody>
                    {students.map((student) => (
                        <TableRow key={student.id}>
                            <TableCell>
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold text-text-main text-sm">
                                        {student.name}
                                    </span>
                                    <span className="text-text-muted text-xs font-normal">
                                        {student.email}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <span className="text-text-muted text-sm">
                                    {student.group}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${alertBadge[student.level]}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${alertDot[student.level]}`} />
                                </span>
                            </TableCell>
                            <TableCell className="text-right">
                                <Link
                                    href={student.href}
                                    className="inline-flex items-center gap-1 text-sm font-medium text-text-muted hover:text-brand-primary transition-colors"
                                >
                                    Ver <ArrowRight size={14} />
                                </Link>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-border-line flex justify-center">
                <Link
                    href={viewAllHref}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-brand-primary transition-colors"
                >
                    Ver todos <ArrowRight size={14} />
                </Link>
            </div>

        </Card>
    );
};
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Card } from '../ui/Card';
import {
    Table, TableHeader, TableHead,
    TableBody, TableRow, TableCell
} from '../ui/Table';

type AlertLevel = 'error' | 'warning' | 'success';

interface RiskAlert {
    id: number;
    name: string;
    email: string;
    level: AlertLevel;
    href: string;
}

interface RiskAlertsTableProps {
    alerts: RiskAlert[];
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

export const RiskAlertsTable: React.FC<RiskAlertsTableProps> = ({
    alerts,
    viewAllHref = '#',
    className = '',
}) => {
    return (
        <Card noPadding className={`w-full overflow-hidden ${className}`}>

            {/* Cabecera */}
            <div className="px-6 py-5 border-b border-border-line shrink-0">
                <h2 className="text-lg font-bold font-sans text-text-main tracking-tight">
                    Alertas de riesgo
                </h2>
            </div>

            {/* Tabla */}
            <Table>
                <TableHeader>
                    <tr>
                        <TableHead className="w-1/2">Alumno</TableHead>
                        <TableHead className="w-1/4">Nivel</TableHead>
                        <TableHead className="w-1/4" />
                    </tr>
                </TableHeader>
                <TableBody>
                    {alerts.map((alert) => (
                        <TableRow key={alert.id}>
                            <TableCell>
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold text-text-main text-sm">
                                        {alert.name}
                                    </span>
                                    <span className="text-text-muted text-xs font-normal">
                                        {alert.email}
                                    </span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${alertBadge[alert.level]}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${alertDot[alert.level]}`} />
                                </span>
                            </TableCell>
                            <TableCell className="text-right">
                                <Link
                                    href={alert.href}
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
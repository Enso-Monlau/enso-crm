import React from 'react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { type BadgeVariant } from '../ui/Badge';
export interface RoleData {
    id: string;
    name: string;
    label: string;
    description?: string;
    slugs: { id: string | number; slug: string; description?: string }[];
    usersCount: number;
    isSystem: boolean;
}

interface RolesTableProps {
    roles: RoleData[];
}

const roleColors: Record<string, BadgeVariant> = {
    admin:   'red',
    sop:     'green',
    teacher: 'yellow',
    student: 'brand', // He cambiado este para que use la lógica de ENSO (o 'blue' si es brand)
    tutor:   'gray',
};

export const RolesTable: React.FC<RolesTableProps> = ({ roles }) => {
    return (
        <div className="flex flex-col gap-5">
            {roles.map((role) => {
                const colorClass = roleColors[role.name] ?? 'gray';

                return (
                    <Card  noPadding
                        key={role.id} 
                        className="overflow-hidden outline-1 -outline-offset-1 outline-border-line bg-bg-card transition-shadow hover:shadow-sm"
                    >
                        {/* Cabecera del rol */}
                        <div className="flex flex-col w-full sm:flex-row sm:items-start justify-between gap-4 px-6 py-5">
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h3 className="text-base font-semibold text-text-main font-sans">
                                        {role.label}
                                    </h3>
                                    <Badge label={role.name} variant={colorClass}/>
                                 
                                </div>
                                {role.description && (
                                    <p className="text-sm text-text-muted font-sans">
                                        {role.description}
                                    </p>
                                )}
                            </div>

                            {/* Contador de usuarios */}
                            <div className="flex items-center shrink-0 sm:mt-1">
                                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-app outline-1 -outline-offset-1 outline-border-line">
                                    <svg className="w-4 h-4 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                    </svg>
                                    <span className="text-sm font-semibold text-text-main font-sans">
                                        {role.usersCount}
                                    </span>
                                    <span className="text-xs text-text-muted font-sans">
                                        usuario{role.usersCount !== 1 ? 's' : ''}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Separador */}
                        <div className="h-px w-full bg-border-line" />

                        {/* Permisos */}
                        <div className="px-6 py-4 bg-bg-app/50 w-full">
                            <h4 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 font-sans">
                                Permisos asignados ({role.slugs.length})
                            </h4>
                            {role.slugs.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {role.slugs.map((slug) => (
                                        <span
                                            key={slug.id}
                                            title={slug.description}
                                            className="inline-flex items-center px-2.5 py-1 rounded-md bg-bg-card outline-1 -outline-offset-1 outline-border-line text-xs font-mono text-text-body hover:outline-text-muted hover:text-text-main transition-all cursor-default shadow-sm"
                                        >
                                            {slug.slug}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans">
                                    Este rol no tiene permisos específicos asignados.
                                </p>
                            )}
                        </div>
                    </Card>
                );
            })}
        </div>
    );
};
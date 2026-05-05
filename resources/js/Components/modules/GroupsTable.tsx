import React from 'react';
import { Pencil, Trash2, Sun, Cloud } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Tag } from '../ui/Tag';
import { Badge } from '../ui/Badge';
import { IconWrapper } from '../ui/IconWrapper';

export interface GroupData {
    id: string;
    name: string;
    source?: 'local' | 'ad';
    tutorName?: string;
    stage?: 'eso' | 'fp' | 'brand';
    year?: string;
    studentsCount?: number;
    risk?: { low: number; high: number; medium: number };
    climate?: 'sunny' | 'cloudy' | 'rainy';
    intervention?: string;
}

interface GroupsTableProps {
    groups: GroupData[];
    role: 'admin' | 'edu' | 'sop';
    onEdit?: (id: string) => void;
    onDelete?: (id: string) => void;
    onView?: (id: string) => void;
}

export const GroupsTable: React.FC<GroupsTableProps> = ({ groups, role, onEdit, onDelete }) => {
    const isAdmin = role === 'admin';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-20">ID</TableHead>}
                    <TableHead sortable className={isAdmin ? 'w-32' : 'w-40'}>Grupo</TableHead>

                    {isAdmin ? (
                        <>
                            <TableHead sortable>Tutor</TableHead>
                            <TableHead>Etapa</TableHead>
                            <TableHead sortable>Año</TableHead>
                            <TableHead sortable>Alumnos</TableHead>
                        </>
                    ) : (
                        <>
                            <TableHead sortable>Alumnos</TableHead>
                            <TableHead>Riesgo</TableHead>
                            <TableHead className="text-center">Clima</TableHead>
                            <TableHead>Intervención</TableHead>
                        </>
                    )}

                    <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
            </TableHeader>

            <TableBody>
                {groups.map((group) => (
                    <TableRow key={group.id}>

                        {isAdmin && (
                            <TableCell className="text-text-muted text-xs font-mono">
                                #{group.id}
                            </TableCell>
                        )}

                        <TableCell className="font-bold text-text-main">
                            {group.name}
                        </TableCell>

                        {isAdmin ? (
                            <>
                                <TableCell className="text-text-body">
                                    {group.tutorName ?? '—'}
                                </TableCell>
                                <TableCell>
                                    {group.stage
                                        ? <Tag label={group.stage.toUpperCase()} theme={group.stage === 'brand' ? 'default' : group.stage} />
                                        : <span className="text-text-muted text-xs">—</span>
                                    }
                                </TableCell>
                                <TableCell className="text-text-body">
                                    {group.year ?? '—'}
                                </TableCell>
                                <TableCell className="text-text-body font-medium">
                                    {group.studentsCount ?? 0}
                                </TableCell>
                            </>
                        ) : (
                            <>
                                <TableCell className="text-text-body font-medium">
                                    {group.studentsCount ?? 0}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1.5">
                                        <Badge label={String(group.risk?.low    ?? 0)} variant="green"  />
                                        <Badge label={String(group.risk?.medium ?? 0)} variant="yellow" />
                                        <Badge label={String(group.risk?.high   ?? 0)} variant="red"    />
                                    </div>
                                </TableCell>
                                <TableCell className="text-center">
                                    <IconWrapper
                                        icon={group.climate === 'sunny' ? <Sun size={16} /> : <Cloud size={16} />}
                                        variant="transparent"
                                        theme="info"
                                    />
                                </TableCell>
                                <TableCell>
                                    <Badge label={group.intervention ?? 'Al día'} variant="green" withDot />
                                </TableCell>
                            </>
                        )}

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="icon-only"
                                    icon={<Pencil size={16} />}
                                    aria-label="Editar"
                                    onClick={() => onEdit?.(group.id)}
                                />
                                <Button
                                    variant="icon-only"
                                    icon={<Trash2 size={16} />}
                                    className="text-state-error hover:bg-state-error-subtle/50"
                                    aria-label="Eliminar"
                                    onClick={() => onDelete?.(group.id)}
                                />
                            </div>
                        </TableCell>

                    </TableRow>
                ))}

                {groups.length === 0 && (
                    <TableRow>
                        <TableCell
                            colSpan={isAdmin ? 7 : 6}
                            className="py-12 text-center text-text-muted text-sm italic"
                        >
                            No hay grupos
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
};

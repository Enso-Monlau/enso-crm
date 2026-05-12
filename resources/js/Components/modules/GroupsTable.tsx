import React from 'react';
import { Eye, Pencil, Trash2, Sun, Cloud } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { IconWrapper } from '../ui/IconWrapper';

export interface GroupData {
    id: string;
    name: string;
    source?: 'local' | 'ad';
    tutorName?: string;
    studentsCount?: number;
    roleName?: string;
    isMine?: boolean;
    risk?: { low: number; high: number; medium: number };
    climate?: 'sunny' | 'cloudy' | null;
}

interface GroupsTableProps {
    groups: GroupData[];
    role: 'admin' | 'edu' | 'sop';
    onEdit?: (id: string) => void;
    onDelete?: (id: string) => void;
    onView?: (id: string) => void;
}

export const GroupsTable: React.FC<GroupsTableProps> = ({ groups, role, onEdit, onDelete, onView }) => {
    const isAdmin = role === 'admin';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-[8%]">ID</TableHead>}
                    <TableHead sortable className={isAdmin ? 'w-[28%]' : 'w-[35%]'}>Grupo</TableHead>

                    {isAdmin ? (
                        <>
                            <TableHead sortable className="w-[37%]">Responsables</TableHead>
                            <TableHead sortable className="w-[12%] text-right">Alumnos</TableHead>
                        </>
                    ) : (
                        <>
                            <TableHead sortable className="w-[15%]">Alumnos</TableHead>
                            <TableHead className="w-[25%]">Riesgo</TableHead>
                            <TableHead className="w-[12%] text-center">Clima</TableHead>
                        </>
                    )}

                    <TableHead className="w-[15%] text-center">Acciones</TableHead>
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
                            <div className="flex items-center gap-2 flex-wrap">
                                {group.name}
                                {group.roleName && (
                                    <Badge label={group.roleName} variant="gray" withDot={false} />
                                )}
                            </div>
                            {group.isMine && (
                                <span title="Grupo bajo tu gestión"
                                    className="inline-block mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-primary bg-brand-surface px-1.5 py-0.5 rounded-sm">
                                    Mi grupo
                                </span>
                            )}
                        </TableCell>

                        {isAdmin ? (
                            <>
                                <TableCell className="text-text-body text-sm">
                                    {group.tutorName ?? <span className="text-text-muted italic">Sin asignar</span>}
                                </TableCell>
                                <TableCell className="text-text-body text-sm text-right">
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
                                    {group.climate != null ? (
                                        <IconWrapper
                                            icon={group.climate === 'sunny' ? <Sun size={16} /> : <Cloud size={16} />}
                                            variant="transparent"
                                            theme={group.climate === 'sunny' ? 'success' : 'warning'}
                                        />
                                    ) : (
                                        <span className="text-text-muted text-sm">—</span>
                                    )}
                                </TableCell>
                            </>
                        )}

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                {isAdmin ? (
                                    <>
                                        <Button
                                            variant="icon-only"
                                            icon={<Pencil size={16} />}
                                            aria-label="Editar"
                                            onClick={() => onEdit?.(group.id)}
                                        />
                                        <Button
                                            variant="danger-icon-rounded"
                                            icon={<Trash2 size={16} />}
                                            aria-label="Eliminar"
                                            onClick={() => onDelete?.(group.id)}
                                        />
                                    </>
                                ) : (
                                    <Button
                                        variant="icon-only"
                                        icon={<Eye size={16} />}
                                        aria-label="Ver grupo"
                                        onClick={() => onView?.(group.id)}
                                    />
                                )}
                            </div>
                        </TableCell>

                    </TableRow>
                ))}

                {groups.length === 0 && (
                    <TableRow>
                        <TableCell
                            colSpan={isAdmin ? 5 : 5}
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

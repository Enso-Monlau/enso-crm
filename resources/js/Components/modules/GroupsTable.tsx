import React from 'react';
import { Eye, Pencil, Sun, Cloud, ArrowRight } from 'lucide-react';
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
    onView?: (id: string) => void;
}

export const GroupsTable: React.FC<GroupsTableProps> = ({ groups, role, onEdit, onView }) => {
    const isAdmin = role === 'admin';
    const isSop   = role === 'sop';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-[8%]">ID</TableHead>}
                    <TableHead className={isAdmin ? 'w-[28%]' : 'w-[35%]'}>Grupo</TableHead>

                    {isAdmin ? (
                        <>
                            <TableHead className="w-[37%]">Responsables</TableHead>
                            <TableHead className="w-[12%] text-right">Alumnos</TableHead>
                        </>
                    ) : (
                        <>
                            <TableHead className="w-[15%]">Alumnos</TableHead>
                            <TableHead className="w-[25%]">Riesgo</TableHead>
                            <TableHead className="w-[12%] text-center">Clima</TableHead>
                        </>
                    )}

                    <TableHead className={`text-right ${isAdmin ? 'w-[15%]' : isSop ? 'w-[15%]' : 'w-[15%]'}`} />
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

                        <TableCell>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-text-main text-sm">{group.name}</span>
                                {group.roleName && (
                                    <Badge label={group.roleName} variant="gray" withDot={false} />
                                )}
                            </div>
                            {group.isMine && (
                                <Badge label="Mi grupo" variant="blue" withDot={false} />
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
                                <TableCell className="text-text-body text-sm">
                                    {group.studentsCount ?? 0}
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-1.5">
                                        <Badge label={String(group.risk?.low    ?? 0)} variant="green"  withDot={false} />
                                        <Badge label={String(group.risk?.medium ?? 0)} variant="yellow" withDot={false} />
                                        <Badge label={String(group.risk?.high   ?? 0)} variant="red"    withDot={false} />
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
                                    <Button
                                        variant="icon-only"
                                        icon={<Pencil size={16} />}
                                        aria-label="Editar"
                                        onClick={() => onEdit?.(group.id)}
                                    />
                                ) : (
                                    <>
                                        <Button
                                            variant="icon-only"
                                            icon={<ArrowRight size={16} />}
                                            aria-label="Ver grupo"
                                            onClick={() => onView?.(group.id)}
                                        />
                                        {isSop && onEdit && (
                                            <Button
                                                variant="icon-only"
                                                icon={<Pencil size={16} />}
                                                aria-label="Editar grupo"
                                                onClick={() => onEdit(group.id)}
                                            />
                                        )}
                                    </>
                                )}
                            </div>
                        </TableCell>

                    </TableRow>
                ))}

                {groups.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={5} className="py-12 text-center text-text-muted text-sm italic">
                            No hay grupos
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
};

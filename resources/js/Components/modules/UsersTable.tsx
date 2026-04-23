import React from 'react';
import { Eye, FileText, Pencil, Trash2, Cloud, Smile, Meh, Frown } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { RoleBadge } from '../ui/RoleBadge';
import { Tag } from '../ui/Tag';
import { IconWrapper } from '../ui/IconWrapper';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface UserData {
    id: string;
    name: string;
    dni: string;

    // Admin
    role?: string;
    email?: string;
    location?: string;
    lastAccess?: string;
    status?: 'active' | 'inactive';
    source?: 'local' | 'ad';

    // Sop 
    group?: string;
    stage?: 'eso' | 'fp' | 'brand';
    risk?: 'low' | 'medium' | 'high';
    mood?: 'good' | 'neutral' | 'bad';
    lastFollowUp?: string;

    // Teacher (grupo)
    studentCount?: number;
    riskLow?: number;
    riskMedium?: number;
    riskHigh?: number;
    climate?: 'good' | 'neutral' | 'bad';
    intervention?: 'up-to-date' | 'pending' | 'urgent';
}

type TableRole = 'admin' | 'sop' | 'teacher';

interface UsersTableProps {
    users: UserData[];
    role: TableRole;
    onEdit?: (id: string) => void;
    onDelete?: (id: string) => void;
    onView?: (id: string) => void;
    onReport?: (id: string) => void;
    onExport?: (id: string) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const moodIcon = (mood?: 'good' | 'neutral' | 'bad') => {
    switch (mood) {
        case 'good':    return <IconWrapper icon={<Smile size={16} />}  variant="transparent" theme="success" />;
        case 'bad':     return <IconWrapper icon={<Frown size={16} />}  variant="transparent" theme="error"   />;
        default:        return <IconWrapper icon={<Meh size={16} />}    variant="transparent" theme="warning"  />;
    }
};

const riskVariant = (risk?: 'low' | 'medium' | 'high') => {
    switch (risk) {
        case 'low':     return 'green';
        case 'medium':  return 'yellow';
        case 'high':    return 'red';
        default:        return 'gray';
    }
};

const interventionVariant = (v?: 'up-to-date' | 'pending' | 'urgent') => {
    switch (v) {
        case 'up-to-date':  return { variant: 'green'  as const, label: 'Al día'    };
        case 'pending':     return { variant: 'yellow' as const, label: 'Pendiente' };
        case 'urgent':      return { variant: 'red'    as const, label: 'Urgente'   };
        default:            return { variant: 'gray'   as const, label: '-'         };
    }
};

const climateIcon = (climate?: 'good' | 'neutral' | 'bad') => (
    <IconWrapper
        icon={<Cloud size={16} />}
        variant="transparent"
        theme={climate === 'good' ? 'success' : climate === 'bad' ? 'error' : 'warning'}
    />
);

// ─── Componente ───────────────────────────────────────────────────────────────

export const UsersTable: React.FC<UsersTableProps> = ({
    users,
    role,
    onEdit,
    onDelete,
    onView,
    onReport,
    onExport,
}) => {
    const isAdmin = role === 'admin';
    const isSop   = role === 'sop';
    const isTeacher = role === 'teacher';

    // Columna de identidad: cabecera
    const identityLabel = isAdmin ? 'Identidad' : isSop ? 'Alumno' : 'Grupo';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead sortable className="w-24">ID / Ref</TableHead>}

                    <TableHead sortable className={isAdmin ? 'w-48' : 'w-56'}>
                        {identityLabel}
                    </TableHead>

                    {/* ── Admin ── */}
                    {isAdmin && (
                        <>
                            <TableHead>Rol</TableHead>
                            <TableHead>Contacto</TableHead>
                            <TableHead sortable>Acceso</TableHead>
                            <TableHead>Estado</TableHead>
                        </>
                    )}

                    {/* ── SOP ── */}
                    {isSop && (
                        <>
                            <TableHead sortable>Grupo</TableHead>
                            <TableHead>Etapa</TableHead>
                            <TableHead className="text-center">Riesgo</TableHead>
                            <TableHead className="text-center">Ánimo</TableHead>
                            <TableHead>Seguimiento</TableHead>
                        </>
                    )}

                    {/* ── Teacher ── */}
                    {isTeacher && (
                        <>
                            <TableHead sortable>Alumnos</TableHead>
                            <TableHead sortable>Riesgo</TableHead>
                            <TableHead className="text-center">Clima</TableHead>
                            <TableHead>Intervención</TableHead>
                        </>
                    )}

                    <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
            </TableHeader>

            <TableBody>
                {users.map((user) => {
                    const intervention = interventionVariant(user.intervention);

                    return (
                        <TableRow key={user.id}>

                            {/* ID — solo admin */}
                            {isAdmin && (
                                <TableCell className="text-text-muted text-xs font-mono">
                                    #{user.id}
                                </TableCell>
                            )}

                            {/* Identidad / nombre */}
                            <TableCell>
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-bold text-text-main text-sm">{user.name}</span>
                                    <span className="text-xs text-text-muted">{user.dni}</span>
                                </div>
                            </TableCell>

                            {/* ── Admin columns ── */}
                            {isAdmin && (
                                <>
                                    <TableCell>
                                        <div className="flex">
                                            <RoleBadge role={user.role || 'User'} />
                                            {user.source === 'ad' && (
                                                <Badge label="Azure AD" variant="blue" withDot={false} />
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-text-body text-sm">{user.email}</TableCell>
                                    <TableCell className="text-text-body text-sm">{user.lastAccess ? user.lastAccess : '-'}</TableCell>
                                    <TableCell>
                                        <Badge
                                            label={user.status === 'active' ? 'Activo' : 'Inactivo'}
                                            variant={user.status === 'active' ? 'green' : 'gray'}
                                            withDot
                                        />
                                    </TableCell>
                                </>
                            )}

                            {/* ── SOP columns ── */}
                            {isSop && (
                                <>
                                    <TableCell>
                                        <Badge label={user.group || '-'} variant="gray" />
                                    </TableCell>
                                    <TableCell>
                                        {user.stage && <Tag label={user.stage.toUpperCase()} theme={user.stage} />}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <Badge
                                            label={user.risk ? user.risk.charAt(0).toUpperCase() + user.risk.slice(1) : 'None'}
                                            variant={riskVariant(user.risk)}
                                        />
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {moodIcon(user.mood)}
                                    </TableCell>
                                    <TableCell className="text-text-body text-sm">
                                        {user.lastFollowUp}
                                    </TableCell>
                                </>
                            )}

                            {/* ── Teacher (grupo) columns ── */}
                            {isTeacher && (
                                <>
                                    <TableCell className="text-text-body text-sm">
                                        {user.studentCount ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1.5">
                                            {user.riskHigh !== undefined && (
                                                <Badge label={String(user.riskHigh)}   variant="red"    />
                                            )}
                                            {user.riskMedium !== undefined && (
                                                <Badge label={String(user.riskMedium)} variant="yellow" />
                                            )}
                                            {user.riskLow !== undefined && (
                                                <Badge label={String(user.riskLow)}    variant="green"  />
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {climateIcon(user.climate)}
                                    </TableCell>
                                    <TableCell>
                                        <Badge label={intervention.label} variant={intervention.variant} withDot />
                                    </TableCell>
                                </>
                            )}

                            {/* ── Acciones condicionales ── */}
                            <TableCell>
                                <div className="flex items-center justify-end gap-2">
                                    {/* Ver perfil — SOP y Teacher */}
                                    {(isSop || isTeacher) && (
                                        <Button
                                            variant="icon-only"
                                            icon={<Eye size={16} />}
                                            aria-label="Ver perfil"
                                            onClick={() => onView?.(user.id)}
                                        />
                                    )}

                                    {/* Informe PDF — solo SOP (alumnos) */}
                                    {isSop && (
                                        <Button
                                            variant="icon-only"
                                            icon={<FileText size={16} />}
                                            aria-label="Ver informe"
                                            onClick={() => onReport?.(user.id)}
                                        />
                                    )}

                                    {/* Editar — todos los roles */}
                                    <Button
                                        variant="icon-only"
                                        icon={<Pencil size={16} />}
                                        aria-label="Editar"
                                        onClick={() => onEdit?.(user.id)}
                                    />

                                    {/* Eliminar — solo admin */}
                                    {isAdmin && (
                                        <Button
                                            variant="icon-only"
                                            icon={<Trash2 size={16} />}
                                            aria-label="Eliminar"
                                            onClick={() => onDelete?.(user.id)}
                                        />
                                    )}
                                </div>
                            </TableCell>

                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
};
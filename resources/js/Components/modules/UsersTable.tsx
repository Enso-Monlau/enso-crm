import React from 'react';
import { Eye, FileText, Pencil, Smile, Meh, Frown, Share2, ArrowRight } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { RoleBadge } from '../ui/RoleBadge';
import { IconWrapper } from '../ui/IconWrapper';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface UserData {
    id: string;
    name: string;

    // Admin
    role?: string;
    email?: string;
    lastAccess?: string;
    status?: 'active' | 'inactive' | 'pending';
    source?: 'local' | 'ad';

    // SOP / Teacher
    group?: string;
    risk?: 'low' | 'medium' | 'high';
    mood?: 'great' | 'good' | 'regular' | 'bad' | null;
    totalGames?: number;
    completedGames?: number;
    completionPct?: number;
    isMine?: boolean;
}

type TableRole = 'admin' | 'sop' | 'teacher';

interface UsersTableProps {
    users: UserData[];
    role: TableRole;
    onEdit?: (id: string) => void;
    onReport?: (id: string) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const moodIcon = (mood?: 'great' | 'good' | 'regular' | 'bad' | null) => {
    switch (mood) {
        case 'great':   return <IconWrapper icon={<Smile size={16} />} variant="transparent" theme="success" />;
        case 'good':    return <IconWrapper icon={<Smile size={16} />} variant="transparent" theme="info"    />;
        case 'regular': return <IconWrapper icon={<Meh   size={16} />} variant="transparent" theme="warning" />;
        case 'bad':     return <IconWrapper icon={<Frown size={16} />} variant="transparent" theme="error"   />;
        default:        return <span className="text-text-muted text-sm">—</span>;
    }
};

const riskVariant = (risk?: 'low' | 'medium' | 'high') => {
    switch (risk) {
        case 'low':    return 'green'  as const;
        case 'medium': return 'yellow' as const;
        case 'high':   return 'red'    as const;
        default:       return 'gray'   as const;
    }
};

const riskLabel = (risk?: 'low' | 'medium' | 'high') => {
    switch (risk) {
        case 'low':    return 'Bajo';
        case 'medium': return 'Medio';
        case 'high':   return 'Alto';
        default:       return '—';
    }
};

const statusVariant = (status?: 'active' | 'inactive' | 'pending') => {
    switch (status) {
        case 'active':   return 'green' as const;
        case 'inactive': return 'gray'  as const;
        case 'pending':  return 'blue'  as const;
        default:         return 'gray'  as const;
    }
};

const ProgressCell = ({ total, completed, pct }: { total: number; completed: number; pct: number }) =>
    total > 0 ? (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted font-sans">{completed} / {total}</span>
                <span className="text-xs font-semibold text-text-main font-sans">{pct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-bg-app overflow-hidden border border-border-line">
                <div
                    className="h-full rounded-full bg-brand-primary transition-all duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    ) : (
        <span className="text-text-muted text-xs font-sans">Sin colecciones</span>
    );

// ─── Componente ───────────────────────────────────────────────────────────────

export const UsersTable: React.FC<UsersTableProps> = ({
    users,
    role,
    onEdit,
    onReport,
}) => {
    const isAdmin   = role === 'admin';
    const isSop     = role === 'sop';
    const isTeacher = role === 'teacher';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-[8%]">ID / Ref</TableHead>}

                    <TableHead className={isAdmin ? 'w-[22%]' : isSop ? 'w-[25%]' : 'w-[28%]'}>
                        {isAdmin ? 'Identidad' : 'Alumno'}
                    </TableHead>

                    {isAdmin && (
                        <>
                            <TableHead className="w-[18%]">Rol</TableHead>
                            <TableHead className="w-[25%]">Contacto</TableHead>
                            <TableHead className="w-[14%]">Estado</TableHead>
                        </>
                    )}

                    {isSop && (
                        <>
                            <TableHead className="w-[15%]">Grupo</TableHead>
                            <TableHead className="w-[11%] text-center">Riesgo</TableHead>
                            <TableHead className="w-[9%] text-center">Ánimo</TableHead>
                            <TableHead className="w-[27%]">Progreso</TableHead>
                        </>
                    )}

                    {isTeacher && (
                        <>
                            <TableHead className="w-[19%]">Grupo</TableHead>
                            <TableHead className="w-[13%] text-center">Riesgo</TableHead>
                            <TableHead className="w-[10%] text-center">Ánimo</TableHead>
                            <TableHead className="w-[17%]">Progreso</TableHead>
                        </>
                    )}

                    <TableHead className="w-[13%] text-right" />
                </TableRow>
            </TableHeader>

            <TableBody>
                {users.map((user) => (
                    <TableRow key={user.id}>

                        {isAdmin && (
                            <TableCell className="text-text-muted text-xs font-mono">
                                #{user.id}
                            </TableCell>
                        )}

                        <TableCell>
                            {isAdmin ? (
                                <span className="font-semibold text-text-main text-sm">{user.name}</span>
                            ) : (
                                <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-semibold text-text-main text-sm">{user.name}</span>
                                        {isSop && user.isMine && (
                                            <Badge label="Mi alumno" variant="blue" withDot={false} />
                                        )}
                                    </div>
                                    {user.email && <span className="text-text-muted text-xs">{user.email}</span>}
                                </div>
                            )}
                        </TableCell>

                        {isAdmin && (
                            <>
                                <TableCell>
                                    <div className="flex gap-1">
                                        <RoleBadge role={user.role || 'User'} />
                                        {user.source === 'ad' && <Badge label="Azure AD" withDot={false} />}
                                    </div>
                                </TableCell>
                                <TableCell className="text-text-body text-sm">{user.email}</TableCell>
                                <TableCell>
                                    <Badge label={user.status} variant={statusVariant(user.status)} withDot />
                                </TableCell>
                            </>
                        )}

                        {isSop && (
                            <>
                                <TableCell>
                                    <Badge label={user.group || '—'} variant="gray" withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge label={riskLabel(user.risk)} variant={riskVariant(user.risk)} withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    {moodIcon(user.mood)}
                                </TableCell>
                                <TableCell>
                                    <ProgressCell
                                        total={user.totalGames ?? 0}
                                        completed={user.completedGames ?? 0}
                                        pct={user.completionPct ?? 0}
                                    />
                                </TableCell>
                            </>
                        )}

                        {isTeacher && (
                            <>
                                <TableCell>
                                    <Badge label={user.group || '—'} variant="gray" withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge label={riskLabel(user.risk)} variant={riskVariant(user.risk)} withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    {moodIcon(user.mood)}
                                </TableCell>
                                <TableCell>
                                    <ProgressCell
                                        total={user.totalGames ?? 0}
                                        completed={user.completedGames ?? 0}
                                        pct={user.completionPct ?? 0}
                                    />
                                </TableCell>
                            </>
                        )}

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                {(isSop || isTeacher) && (
                                    <>
                                        <Button
                                            variant="icon-only"
                                            icon={<ArrowRight size={16} />}
                                            aria-label="Ver informe"
                                            onClick={() => onReport?.(user.id)}
                                        />
                                    </>
                                )}

                                {isAdmin && (
                                    <Button
                                        variant="icon-only"
                                        icon={<Pencil size={16} />}
                                        aria-label="Editar"
                                        onClick={() => onEdit?.(user.id)}
                                    />
                                )}
                            </div>
                        </TableCell>

                    </TableRow>
                ))}

                {users.length === 0 && (
                    <TableRow>
                        <TableCell colSpan={6} className="py-12 text-center text-text-muted text-sm italic">
                            No hay usuarios
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
};

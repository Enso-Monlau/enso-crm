import React from 'react';
import { Eye, FileText, Pencil, Trash2, Smile, Meh, Frown, Share2 } from 'lucide-react';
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
    lastFollowUp?: string;
}

type TableRole = 'admin' | 'sop' | 'teacher';

interface UsersTableProps {
    users: UserData[];
    role: TableRole;
    onEdit?: (id: string) => void;
    onView?: (id: string) => void;
    onReport?: (id: string) => void;
    onReferral?: (id: string) => void;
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

const statusVariant = (status?: 'active' | 'inactive' | 'pending' ) => {
    switch (status) {
        case 'active': return 'green' as const;
        case 'inactive': return 'gray' as const;
        case 'pending': return 'blue' as const;
        default: return 'gray' as const;    
    }
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const UsersTable: React.FC<UsersTableProps> = ({
    users,
    role,
    onEdit,
    onView,
    onReport,
    onReferral,
}) => {
    const isAdmin   = role === 'admin';
    const isSop     = role === 'sop';
    const isTeacher = role === 'teacher';

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    {isAdmin && <TableHead className="w-[8%]">ID / Ref</TableHead>}

                    <TableHead sortable className={isAdmin ? 'w-[22%]' : isSop ? 'w-[25%]' : 'w-[40%]'}>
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
                            <TableHead sortable className="w-[18%]">Grupo</TableHead>
                            <TableHead className="w-[12%] text-center">Riesgo</TableHead>
                            <TableHead className="w-[10%] text-center">Ánimo</TableHead>
                            <TableHead className="w-[22%]">Último seguimiento</TableHead>
                        </>
                    )}

                    {isTeacher && (
                        <>
                            <TableHead sortable className="w-[27%]">Grupo</TableHead>
                            <TableHead className="w-[15%] text-center">Riesgo</TableHead>
                            <TableHead className="w-[11%] text-center">Ánimo</TableHead>
                        </>
                    )}

                    <TableHead className="w-[13%] text-right">Acciones</TableHead>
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
                                <span className="font-bold text-text-main text-sm">{user.name}</span>
                        </TableCell>

                        {isAdmin && (
                            <>
                                <TableCell>
                                    <div className="flex gap-1">
                                        <RoleBadge role={user.role || 'User'} />
                                        {user.source === 'ad' && (
                                            <Badge label="Azure AD" withDot={false} />
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-text-body text-sm">{user.email}</TableCell>
                                <TableCell>
                                    <Badge
                                        label={user.status}
                                        variant={statusVariant(user.status)}
                                        withDot
                                    />
                                </TableCell>
                            </>
                        )}

                        {isSop && (
                            <>
                                <TableCell>
                                    <Badge label={user.group || '—'} variant="gray" withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge
                                        label={user.risk ? user.risk.charAt(0).toUpperCase() + user.risk.slice(1) : '—'}
                                        variant={riskVariant(user.risk)}
                                        withDot={false}
                                    />
                                </TableCell>
                                <TableCell className="text-center">
                                    {moodIcon(user.mood)}
                                </TableCell>
                                <TableCell className="text-text-body text-sm">
                                    {user.lastFollowUp ?? '—'}
                                </TableCell>
                            </>
                        )}

                        {isTeacher && (
                            <>
                                <TableCell>
                                    <Badge label={user.group || '—'} variant="gray" withDot={false} />
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge
                                        label={user.risk ? user.risk.charAt(0).toUpperCase() + user.risk.slice(1) : '—'}
                                        variant={riskVariant(user.risk)}
                                        withDot={false}
                                    />
                                </TableCell>
                                <TableCell className="text-center">
                                    {moodIcon(user.mood)}
                                </TableCell>
                            </>
                        )}

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                {(isSop || isTeacher) && (
                                    <>
                                        {isTeacher && onReferral && (
                                            <Button
                                                variant="icon-only"
                                                icon={<Share2 size={16} />}
                                                aria-label="Derivar a Orientación"
                                                onClick={() => onReferral(user.id)}
                                            />
                                        )}
                                        <Button
                                            variant="icon-only"
                                            icon={<Eye size={16} />}
                                            aria-label="Ver perfil"
                                            onClick={() => onView?.(user.id)}
                                        />
                                        <Button
                                            variant="icon-only"
                                            icon={<FileText size={16} />}
                                            aria-label="Ver informe"
                                            onClick={() => onReport?.(user.id)}
                                        />
                                    </>
                                )}
                                
                                {isAdmin && (
                                    <>
                                        <Button
                                            variant="icon-only"
                                            icon={<Pencil size={16} />}
                                            aria-label="Editar"
                                            onClick={() => onEdit?.(user.id)}
                                        />

                                    </>
                                )}
                            </div>
                        </TableCell>

                    </TableRow>
                ))}

                {users.length === 0 && (
                    <TableRow>
                        <TableCell
                            colSpan={isAdmin ? 6 : isSop ? 6 : 5}
                            className="py-12 text-center text-text-muted text-sm italic"
                        >
                            No hay usuarios
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
};

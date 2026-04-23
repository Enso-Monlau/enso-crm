import React from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Badge } from '../ui/Badge';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface RoleData {
    id: string;
    name: string;
    label: string;
    slugs: { id: string | number; slug: string }[];
    usersCount: number;
    isSystem: boolean;
}

interface RolesTableProps {
    roles: RoleData[];
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const RolesTable: React.FC<RolesTableProps> = ({ roles }) => {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead sortable className="w-40">Rol</TableHead>
                    <TableHead className="w-24 text-center">Usuarios</TableHead>
                    <TableHead>Permisos asignados</TableHead>
                </TableRow>
            </TableHeader>

            <TableBody>
                {roles.map((role) => (
                    <TableRow key={role.id}>

                        <TableCell>
                            <div className="flex flex-col gap-0.5">
                                <span className="font-bold text-text-main text-sm">{role.label}</span>
                                <span className="text-xs font-mono text-text-muted">{role.name}</span>
                            </div>
                        </TableCell>

                        <TableCell className="text-center">
                            <Badge label={String(role.usersCount)} variant="blue" withDot={false} />
                        </TableCell>

                        <TableCell>
                            <div className="flex flex-wrap gap-1.5">
                                {role.slugs.length > 0 ? (
                                    role.slugs.map((slug) => (
                                        <Badge key={slug.id} label={slug.slug} variant="gray" withDot={false} />
                                    ))
                                ) : (
                                    <span className="text-xs text-text-muted italic">Sin permisos asignados</span>
                                )}
                            </div>
                        </TableCell>

                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
};

import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface RoleData {
    id: string;
    name: string;       // ej: "admin", "sop", "tutor"
    label: string;      // ej: "Administrador", "Orientación", "Tutor"
    slugs: string[];    // slugs asignados a este rol
    usersCount: number; 
    isSystem: boolean;  // los roles del sistema no se pueden eliminar
}

interface RolesTableProps {
    roles: RoleData[];
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const RolesTable: React.FC<RolesTableProps> = ({ roles, onEdit, onDelete }) => {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead sortable className="w-40">Rol</TableHead>
                    <TableHead className="w-24 text-center">Usuarios</TableHead>
                    <TableHead>Permisos asignados</TableHead>
                    <TableHead className="text-right w-24">Acciones</TableHead>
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
                                        <Badge key={slug} label={slug} variant="gray" withDot={false} />
                                    ))
                                ) : (
                                    <span className="text-xs text-text-muted italic">Sin permisos asignados</span>
                                )}
                            </div>
                        </TableCell>

                        <TableCell>
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="icon-only"
                                    icon={<Pencil size={16} />}
                                    aria-label="Editar rol"
                                    onClick={() => onEdit(role.id)}
                                />
                                <Button
                                    variant="icon-only"
                                    icon={<Trash2 size={16} />}
                                    aria-label="Eliminar rol"
                                    onClick={() => onDelete(role.id)}
                                    disabled={role.isSystem}
                                    className={role.isSystem
                                        ? 'opacity-30 cursor-not-allowed'
                                        : 'text-state-error hover:bg-state-error-subtle/50'
                                    }
                                />
                            </div>
                        </TableCell>

                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
};
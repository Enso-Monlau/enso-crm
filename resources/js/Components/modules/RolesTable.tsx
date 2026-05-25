import React from "react";
import { Badge, type BadgeVariant } from "../ui/Badge";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Users, ShieldAlert, Key } from "lucide-react";

export interface RoleData {
    id: string;
    name: string;
    label: string;
    description?: string;
    slugs: { id: string | number; slug: string; description?: string }[];
    membersCount: number;
    isSystem: boolean;
    systemGroup?: {
        id: string;
        name: string;
        directMembersCount: number;
    } | null;
}

interface RolesTableProps {
    roles: RoleData[];
    onManageMembers?: (role: RoleData) => void;
}

const roleColors: Record<string, BadgeVariant> = {
    admin: "red",
    sop: "green",
    teacher: "yellow",
    student: "brand",
    family: "gray",
};

export const RolesTable: React.FC<RolesTableProps> = ({
    roles,
    onManageMembers,
}) => {
    return (
        <div className="grid grid-cols-1 gap-5">
            {roles.map((role) => {
                const colorClass = roleColors[role.name] ?? "gray";

                return (
                    <Card
                        noPadding
                        key={role.id}
                        className="overflow-hidden outline-1 -outline-offset-1 outline-border-line bg-bg-card transition-all hover:shadow-sm"
                    >
                        {/* Header y Acciones */}
                        <div className="flex flex-col w-full md:flex-row md:items-start justify-between gap-5 p-5 bg-bg-app/30 border-b border-border-line">
                            <div className="flex flex-col gap-2 flex-1">
                                <div className="flex flex-col items-start gap-3 flex-wrap">
                                    <h3 className="text-lg font-bold text-text-main font-sans tracking-tight">
                                        {role.label}
                                    </h3>
                                    <div className="flex gap-2">
                                        <Badge
                                            label={role.name}
                                            variant={colorClass}
                                            withDot={false}
                                        />
                                        {role.systemGroup && (
                                            <div className="flex items-center gap-1 px-2.5 py-1 bg-bg-app rounded-md outline-1 -outline-offset-1 outline-border-line">
                                                <ShieldAlert
                                                    size={12}
                                                    className="text-text-muted"
                                                />
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted font-sans">
                                                    Grupo Base:{" "}
                                                    {role.systemGroup.name}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Metadatos (Usuarios) y Botón */}
                            <div className="flex items-center gap-4 shrink-0 mt-2 md:mt-0">
                                <div className="flex flex-col items-end">
                                    <div className="flex items-center gap-1.5 text-text-main">
                                        <Users size={16} />
                                        <span className="text-base font-bold font-sans">
                                            {role.membersCount}
                                        </span>
                                    </div>
                                    <span className="text-xs text-text-muted font-sans">
                                        usuario
                                        {role.membersCount !== 1 ? "s" : ""}
                                    </span>
                                </div>

                                {onManageMembers && (
                                    <>
                                        <div className="w-px h-8 bg-border-line hidden sm:block" />
                                        <Button
                                            variant="secondary"
                                            onClick={() =>
                                                onManageMembers(role)
                                            }
                                            className="px-6"
                                        >
                                            Configurar
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Permisos (Slugs) */}
                        <div className="p-5 flex flex-col gap-3">
                            <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans flex items-center gap-2">
                                <Key size={14} /> Permisos técnicos (
                                {role.slugs.length})
                            </h4>
                            {role.slugs.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {role.slugs.map((slug) => (
                                        <span
                                            key={slug.id}
                                            title={slug.description}
                                            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-bg-app outline-1 -outline-offset-1 outline-border-line text-xs font-mono text-text-main shadow-sm cursor-help hover:bg-bg-card transition-colors"
                                        >
                                            {slug.slug}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-4 py-3 bg-bg-app/50 rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed">
                                    <p className="text-sm text-text-muted italic font-sans">
                                        Este rol no tiene permisos de sistema
                                        específicos asignados.
                                    </p>
                                </div>
                            )}
                        </div>
                    </Card>
                );
            })}
        </div>
    );
};

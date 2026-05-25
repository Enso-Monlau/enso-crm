import React, { useState, useEffect } from "react";
import { SlideOver } from "../ui/SlideOver";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";
import { Users, Loader2, Shield } from "lucide-react";
import { toast } from "@/lib/toast";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RoleMemberData {
    id: string;
    name: string;
    email: string;
    isDirectMember: boolean;
    isAdMember: boolean;
}

interface RoleAdGroupData {
    id: string;
    adGroupId: string;
    name: string;
}

export interface RoleMembersSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    roleId: string;
    roleLabel: string;
    roleName: string;
    systemGroupName: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? "";
}

async function apiFetch(url: string, options?: RequestInit): Promise<Response> {
    const res = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrfToken(),
            ...options?.headers,
        },
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const RoleMembersSlideOver: React.FC<RoleMembersSlideOverProps> = ({
    isOpen,
    onClose,
    roleId,
    roleLabel,
    roleName,
    systemGroupName,
}) => {
    const [members, setMembers]           = useState<RoleMemberData[]>([]);
    const [adGroups, setAdGroups]         = useState<RoleAdGroupData[]>([]);
    const [loading, setLoading]           = useState(false);
    const [memberSelectKey, setMemberSelectKey]   = useState(0);
    const [adGroupSelectKey, setAdGroupSelectKey] = useState(0);

    useEffect(() => {
        if (!isOpen) { setMembers([]); setAdGroups([]); return; }
        setLoading(true);
        Promise.all([
            fetch(`/api/roles/${roleId}/members`).then((r) => r.json()),
            fetch(`/api/roles/${roleId}/ad-groups`).then((r) => r.json()),
        ]).then(([membersData, adGroupsData]) => {
            setMembers(membersData);
            setAdGroups(adGroupsData);
        }).catch(() => toast.error("Error al cargar los datos del rol"))
          .finally(() => setLoading(false));
    }, [roleId, isOpen]);

    // ── Direct members ────────────────────────────────────────────────────────

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        const all: AsyncOption[] = await res.json();
        const currentIds = new Set(members.filter((m) => m.isDirectMember).map((m) => m.id));
        return all.filter((o) => !currentIds.has(o.value));
    };

    const handleAddMember = async (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        // Optimistic update
        setMembers((prev) => {
            const existing = prev.find((m) => m.id === value);
            if (existing) return prev.map((m) => m.id === value ? { ...m, isDirectMember: true } : m);
            return [...prev, { id: value, name: option.label, email: (option.meta?.email as string) ?? "", isDirectMember: true, isAdMember: false }];
        });
        setMemberSelectKey((k) => k + 1);
        try {
            await apiFetch(`/api/roles/${roleId}/members`, {
                method: "POST",
                body: JSON.stringify({ userId: value }),
            });
        } catch {
            // Revert
            setMembers((prev) =>
                prev.map((m) => m.id === value ? { ...m, isDirectMember: false } : m)
                    .filter((m) => m.isDirectMember || m.isAdMember)
            );
            toast.error("No se pudo añadir el miembro");
        }
    };

    const handleRemoveMember = async (userId: string) => {
        // Optimistic update
        const snapshot = members;
        setMembers((prev) =>
            prev.map((m) => m.id === userId ? { ...m, isDirectMember: false } : m)
                .filter((m) => m.isDirectMember || m.isAdMember)
        );
        try {
            await apiFetch(`/api/roles/${roleId}/members/${userId}`, { method: "DELETE" });
        } catch {
            setMembers(snapshot);
            toast.error("No se pudo eliminar el miembro");
        }
    };

    // ── AD groups ─────────────────────────────────────────────────────────────

    const loadAdGroups = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/ad-groups/search?q=${encodeURIComponent(query)}`);
        const all: AsyncOption[] = await res.json();
        const currentIds = new Set(adGroups.map((g) => g.adGroupId));
        return all.filter((o) => !currentIds.has(o.value));
    };

    const handleAddAdGroup = async (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        // Optimistic update — temp id until server confirms
        const tempEntry: RoleAdGroupData = { id: `temp-${value}`, adGroupId: value, name: option.label };
        setAdGroups((prev) => [...prev, tempEntry]);
        setAdGroupSelectKey((k) => k + 1);
        try {
            await apiFetch(`/api/roles/${roleId}/ad-groups`, {
                method: "POST",
                body: JSON.stringify({ adGroupId: value }),
            });
            // Refetch to get the real assignation id and updated member list
            const [newMembers, newAdGroups] = await Promise.all([
                fetch(`/api/roles/${roleId}/members`).then((r) => r.json()),
                fetch(`/api/roles/${roleId}/ad-groups`).then((r) => r.json()),
            ]);
            setMembers(newMembers);
            setAdGroups(newAdGroups);
        } catch {
            // Revert optimistic update
            setAdGroups((prev) => prev.filter((g) => g.id !== tempEntry.id));
            toast.error("No se pudo vincular el grupo AD");
        }
    };

    const handleRemoveAdGroup = async (entry: RoleAdGroupData) => {
        // Optimistic update
        const snapshot = adGroups;
        setAdGroups((prev) => prev.filter((g) => g.id !== entry.id));
        try {
            await apiFetch(`/api/roles/${roleId}/ad-groups/${entry.adGroupId}`, { method: "DELETE" });
            // Refetch members to update AD count
            const newMembers = await fetch(`/api/roles/${roleId}/members`).then((r) => r.json());
            setMembers(newMembers);
        } catch {
            setAdGroups(snapshot);
            toast.error("No se pudo desvincular el grupo AD");
        }
    };

    // ── Stats ─────────────────────────────────────────────────────────────────

    const directCount = members.filter((m) => m.isDirectMember).length;
    const adCount     = members.filter((m) => m.isAdMember && !m.isDirectMember).length;

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2">
                    <Shield size={18} className="text-brand-primary" />
                    <span>{roleLabel}</span>
                </div>
            }
            description={`Grupo de sistema: ${systemGroupName} · slug: ${roleName}`}
            footer={<Button variant="ghost" onClick={onClose}>Cerrar</Button>}
        >
            {loading ? (
                <div className="flex items-center justify-center py-20 gap-3 text-text-muted">
                    <Loader2 size={20} className="animate-spin text-brand-primary" />
                    <span className="text-sm font-sans">Cargando...</span>
                </div>
            ) : (
                <div className="flex flex-col gap-8">

                    {/* Stats strip */}
                    <div className="flex gap-3">
                        <div className="flex-1 flex flex-col gap-0.5 px-4 py-3 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                            <span className="text-lg font-bold text-text-main font-sans">{directCount}</span>
                            <span className="text-xs text-text-muted font-sans">Miembros directos</span>
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5 px-4 py-3 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                            <span className="text-lg font-bold text-text-main font-sans">{adCount}</span>
                            <span className="text-xs text-text-muted font-sans">Solo vía Azure AD</span>
                        </div>
                        <div className="flex-1 flex flex-col gap-0.5 px-4 py-3 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                            <span className="text-lg font-bold text-text-main font-sans">{adGroups.length}</span>
                            <span className="text-xs text-text-muted font-sans">Grupos AD vinculados</span>
                        </div>
                    </div>

                    {/* ── Grupos AD ── */}
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-text-main font-sans">
                                Grupos de Azure AD
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Los usuarios de estos grupos obtienen este rol automáticamente al iniciar sesión.
                            </span>
                        </div>

                        <AsyncSelect
                            key={adGroupSelectKey}
                            placeholder="Buscar grupo AD por nombre..."
                            loadOptions={loadAdGroups}
                            value=""
                            onChange={handleAddAdGroup}
                        />

                        {adGroups.length > 0 ? (
                            <div className="flex flex-col gap-2">
                                {adGroups.map((g) => (
                                    <SelectedItem
                                        key={g.id}
                                        title={g.name}
                                        badge={<Badge label="Azure AD" variant="gray" withDot={false} />}
                                        onRemove={() => handleRemoveAdGroup(g)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-3 text-center bg-bg-app/50 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                Sin grupos AD vinculados
                            </p>
                        )}
                    </div>

                    <div className="h-px w-full bg-border-line" />

                    {/* ── Miembro directo ── */}
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-text-main font-sans">
                                Añadir miembro directo
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Asignación individual, independiente de Azure AD.
                            </span>
                        </div>
                        <AsyncSelect
                            key={memberSelectKey}
                            placeholder="Buscar usuario por nombre o email..."
                            loadOptions={loadUsers}
                            value=""
                            onChange={handleAddMember}
                        />
                    </div>

                    <div className="h-px w-full bg-border-line" />

                    {/* ── Lista de miembros ── */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <Users size={15} className="text-text-muted" />
                            <span className="text-sm font-semibold text-text-main font-sans">
                                Todos los miembros ({members.length})
                            </span>
                        </div>

                        {members.length > 0 ? (
                            <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-1">
                                {members.map((member) => (
                                    <SelectedItem
                                        key={member.id}
                                        title={member.name}
                                        subtitle={member.email}
                                        badge={
                                            <div className="flex gap-1">
                                                {member.isDirectMember && (
                                                    <Badge label="Directo" variant="blue" withDot={false} />
                                                )}
                                                {member.isAdMember && (
                                                    <Badge label="Azure AD" variant="gray" withDot={false} />
                                                )}
                                            </div>
                                        }
                                        onRemove={
                                            member.isDirectMember
                                                ? () => handleRemoveMember(member.id)
                                                : undefined
                                        }
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-6 text-center bg-bg-app/50 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                Sin miembros asignados
                            </p>
                        )}
                    </div>
                </div>
            )}
        </SlideOver>
    );
};

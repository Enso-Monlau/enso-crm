import React, { useState, useEffect } from "react";
import { CalendarClock, Trash2, Send, Clock, Lock as LockIcon, User, GraduationCap, ShieldAlert, BookOpen, Users, Layers, Loader2 } from "lucide-react";
import { SlideOver } from "../ui/SlideOver";
import { Tabs } from "../shared/Tabs";
import { TextInput } from "../ui/TextInput";
import { SelectInput } from "../shared/SelectInput";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type UserTab = "general" | "assignments" | "collections";

interface CollectionEntry {
    id: string;
    name: string;
    dueDate: string | null;
    groupName?: string;
}

export interface UserSlideOverData {
    id: string;
    name: string;
    last_name_1?: string;
    last_name_2?: string;
    email: string;
    phone_number?: string;
    status?: "active" | "inactive" | "pending";
    invitationExpiresAt?: string | null;
    roleId: string;
    roleSlug?: string;
    roleSource?: { type: "system_group" | "group" | "ad_group" | "default"; name: string };
    systemGroup?: { id: string; name: string } | null;
    source: "local" | "ad";
    groups: { id: string; name: string }[];
    managedGroups?: { id: string; name: string }[];
    adGroups?: { id: string; name: string }[];
    adLinkedGroups?: { id: string; name: string }[];
    guardians?: { id: string; name: string; email?: string; relationTypeId?: string; }[];
    students?: { id: string; name: string; email?: string; relationTypeId?: string; }[];
}

interface RoleOption { value: string; label: string; }

interface UserSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    user: UserSlideOverData;
    availableRoles: RoleOption[];
    availableRelationTypes: RoleOption[];
    loadGroups: (query: string) => Promise<AsyncOption[]>;
    loadGuardians?: (query: string) => Promise<AsyncOption[]>;
    loadStudents?: (query: string) => Promise<AsyncOption[]>;
    canManageAssignments?: boolean;
    canViewCollections?: boolean;
    onSave: (data: UserSlideOverData) => void;
    onDelete?: (id: string) => void;
    onResendInvitation?: (id: string) => Promise<void>;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const UserSlideOver: React.FC<UserSlideOverProps> = ({
    isOpen, onClose, user, availableRoles, availableRelationTypes,
    loadGroups, loadGuardians, loadStudents,
    canManageAssignments = true, canViewCollections = true,
    onSave, onDelete, onResendInvitation,
}) => {
    const [activeTab, setActiveTab] = useState<UserTab>("general");
    const [draft, setDraft] = useState<UserSlideOverData>(user);
    const [pendingRelType, setPendingRelType] = useState("");
    const [groupCols, setGroupCols] = useState<CollectionEntry[]>([]);
    const [individualCols, setIndividualCols] = useState<CollectionEntry[]>([]);
    const [colsLoaded, setColsLoaded] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);
    const [resendDone, setResendDone] = useState(false);

    useEffect(() => {
        setDraft(user);
        setActiveTab("general");
        setPendingRelType(availableRelationTypes[0]?.value ?? "");
        setGroupCols([]);
        setIndividualCols([]);
        setColsLoaded(false);
        setResendDone(false);
    }, [user.id, isOpen, availableRelationTypes]);

    useEffect(() => {
        if (activeTab !== "collections" || colsLoaded || !user.id) return;
        fetch(`/api/students/${user.id}/collections`)
            .then((r) => r.json())
            .then((data: { groupCollections: CollectionEntry[]; individualCollections: CollectionEntry[]; }) => {
                setGroupCols(data.groupCollections);
                setIndividualCols(data.individualCollections);
                setColsLoaded(true);
            });
    }, [activeTab, colsLoaded, user.id]);

    const activeRoleSlug = availableRoles.find((r) => r.value === draft.roleId)?.value ?? draft.roleSlug ?? "";
    const isStudent = activeRoleSlug === "student";
    const isFamily = activeRoleSlug === "family";

    const tabs = [
        { label: "Información", value: "general" },
        ...(canManageAssignments ? [{ label: "Permisos y Grupos", value: "assignments" }] : []),
        ...(isStudent && canViewCollections ? [{ label: "Colecciones", value: "collections" }] : []),
    ];

    // ── Funciones de gestión (Grupos, Familias, Estudiantes) ──
    const removeGroup = (groupId: string) => setDraft((prev) => ({ ...prev, groups: prev.groups.filter((g) => g.id !== groupId) }));
    const handleGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.groups.some((g) => g.id === value)) return;
        setDraft((prev) => ({ ...prev, groups: [...prev.groups, { id: value, name: option.label }] }));
    };

    const removeManagedGroup = (groupId: string) => setDraft((prev) => ({ ...prev, managedGroups: (prev.managedGroups ?? []).filter((g) => g.id !== groupId) }));
    const handleManagedGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.managedGroups ?? []).some((g) => g.id === value)) return;
        setDraft((prev) => ({ ...prev, managedGroups: [...(prev.managedGroups ?? []), { id: value, name: option.label }] }));
    };

    const removeGuardian = (guardianId: string) => setDraft((prev) => ({ ...prev, guardians: (prev.guardians ?? []).filter((t) => t.id !== guardianId) }));
    const handleGuardianSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.guardians ?? []).some((t) => t.id === value)) return;
        setDraft((prev) => ({
            ...prev, guardians: [...(prev.guardians ?? []), { id: value, name: option.label, email: option.meta?.email ? String(option.meta.email) : undefined, relationTypeId: pendingRelType }],
        }));
    };

    const removeStudent = (studentId: string) => setDraft((prev) => ({ ...prev, students: (prev.students ?? []).filter((s) => s.id !== studentId) }));
    const handleStudentSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.students ?? []).some((s) => s.id === value)) return;
        setDraft((prev) => ({
            ...prev, students: [...(prev.students ?? []), { id: value, name: option.label, email: option.meta?.email ? String(option.meta.email) : undefined, relationTypeId: pendingRelType }],
        }));
    };

    const handleSave = () => { onSave(draft); onClose(); };
    const handleResend = async () => {
        if (!onResendInvitation || resendLoading) return;
        setResendLoading(true);
        try { await onResendInvitation(user.id); setResendDone(true); } 
        finally { setResendLoading(false); }
    };

    const relTypeLabel = (id?: string) => availableRelationTypes.find((r) => r.value === id)?.label ?? id ?? "—";
    const statusBadge = () => {
        switch (draft.status) {
            case "active":   return <Badge label="Activo"    variant="green"  withDot />;
            case "inactive": return <Badge label="Inactivo"  variant="gray"   withDot />;
            case "pending":  return <Badge label="Pendiente" variant="yellow" withDot />;
            default:         return null;
        }
    };

    const isPendingLocal = draft.status === "pending" && draft.source === "local";

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo usuario"}
            description={draft.email || "Gestión de cuenta ensō"}
            width="lg"
            headerTabs={<Tabs options={tabs} value={activeTab} onChange={(v) => setActiveTab(v as UserTab)} />}
            footer={
                <div className="flex justify-between w-full gap-2">
                    {onDelete ? (
                        <Button variant="danger-icon" icon={<Trash2 size={16} />} aria-label="Eliminar" onClick={() => onDelete(user.id)} />
                    ) : <div />}
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave}>Guardar perfil</Button>
                    </div>
                </div>
            }
        >
            {/* ── Tab General ── */}
            {activeTab === "general" && (
                <div className="flex flex-col gap-6">

                    {/* Banner Estado (Visualmente integrado al top) */}
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-bg-card flex items-center justify-center outline-1 -outline-offset-1 outline-border-line">
                                <User size={18} className="text-brand-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Estado de cuenta</span>
                                <div className="mt-1">{statusBadge()}</div>
                            </div>
                        </div>
                        {canManageAssignments && (
                            <div className="flex flex-col sm:items-end">
                                <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Rol asignado</span>
                                <span className="text-sm font-bold text-text-main font-sans mt-1 capitalize">{activeRoleSlug || "Sin rol"}</span>
                            </div>
                        )}
                    </div>

                    {/* Banner Invitación Pendiente */}
                    {isPendingLocal && (
                        <div className="flex items-start gap-3 px-4 py-4 rounded-xl bg-state-warning-subtle border border-state-warning/30">
                            <LockIcon size={18} className="text-state-warning shrink-0 mt-0.5" />
                            <div className="flex flex-col gap-1 flex-1 min-w-0">
                                <span className="text-sm font-bold text-state-warning font-sans">Invitación pendiente</span>
                                <span className="text-xs text-state-warning/80 font-sans leading-relaxed">
                                    El usuario aún no ha iniciado sesión por primera vez ni ha establecido su contraseña.
                                </span>
                                {draft.invitationExpiresAt && (
                                    <span className="flex items-center gap-1.5 text-xs font-bold text-state-warning/70 font-sans mt-1">
                                        <Clock size={12} /> Caduca: {draft.invitationExpiresAt}
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={resendLoading || resendDone}
                                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-sans transition-all bg-bg-card border border-state-warning/20 text-state-warning hover:bg-state-warning/10 disabled:opacity-50"
                            >
                                <Send size={12} /> {resendDone ? "Enviado ✓" : resendLoading ? "..." : "Reenviar"}
                            </button>
                        </div>
                    )}

                    {/* Bloque: Datos Personales */}
                    <div className="flex flex-col gap-4">
                        <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2">
                            Datos Personales
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput label="Nombre" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                            <TextInput label="Email de contacto" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput label="Primer apellido" value={draft.last_name_1 ?? ""} onChange={(e) => setDraft({ ...draft, last_name_1: e.target.value })} />
                            <TextInput label="Segundo apellido" value={draft.last_name_2 ?? ""} onChange={(e) => setDraft({ ...draft, last_name_2: e.target.value })} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput label="Teléfono" value={draft.phone_number ?? ""} placeholder="Ej: 600 111 222" onChange={(e) => setDraft({ ...draft, phone_number: e.target.value })} />
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Asignaciones ── */}
            {activeTab === "assignments" && (
                <div className="flex flex-col gap-8">
                    
                    {/* Bloque: Rol del sistema */}
                    {canManageAssignments && availableRoles.length > 0 && (
                        <div className="flex flex-col gap-4 bg-bg-app/30 p-5 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                            <div className="flex flex-col gap-1">
                                <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                    <ShieldAlert size={16} className="text-brand-primary" /> Permisos y Rol
                                </span>
                                <span className="text-xs text-text-muted font-sans">
                                    El nivel de acceso determina qué puede ver y hacer el usuario en la plataforma.
                                </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                                <SelectInput
                                    label="Rol del sistema"
                                    value={draft.roleId}
                                    options={availableRoles}
                                    onChange={(e) => setDraft({ ...draft, roleId: e.target.value })}
                                />
                                {draft.roleSource && (
                                    <div className="flex items-center gap-2 px-3 py-2.5 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line h-10">
                                        {draft.roleSource.type === "system_group" && <LockIcon size={14} className="text-text-muted" />}
                                        <span className="text-xs font-medium text-text-body font-sans truncate">
                                            Heredado vía: <strong className="text-text-main">{draft.roleSource.name}</strong>
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Bloque: Grupos que administra (Solo profesores/SOP) */}
                    {(activeRoleSlug === "teacher" || activeRoleSlug === "sop") && (
                        <div className="flex flex-col gap-3">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2 flex items-center gap-2">
                                <GraduationCap size={14} /> Grupos Administrados
                            </span>
                            <div className="z-20 relative">
                                <AsyncSelect placeholder="Buscar y asignar grupo a cargo..." loadOptions={loadGroups} value="" onChange={handleManagedGroupSelect} />
                            </div>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {(draft.managedGroups ?? []).length > 0 ? (
                                    (draft.managedGroups ?? []).map((group) => (
                                        <SelectedItem key={group.id} title={group.name} onRemove={() => removeManagedGroup(group.id)} />
                                    ))
                                ) : (
                                    <span className="text-sm text-text-muted italic font-sans px-1">No administra ningún grupo actualmente.</span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Bloque: Grupos asignados manualmente */}
                    <div className="flex flex-col gap-3">
                        <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2 flex items-center gap-2">
                            <Users size={14} /> Grupos asignados manualmente
                        </span>
                        <div className="z-10 relative">
                            <AsyncSelect placeholder="Buscar y añadir a un grupo..." loadOptions={loadGroups} value="" onChange={handleGroupSelect} />
                        </div>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {draft.groups.length > 0 ? (
                                draft.groups.map((group) => (
                                    <SelectedItem key={group.id} title={group.name} onRemove={() => removeGroup(group.id)} />
                                ))
                            ) : (
                                <span className="text-sm text-text-muted italic font-sans px-1">Sin grupos asignados manualmente.</span>
                            )}
                        </div>
                    </div>

                    {/* Bloque: Grupos sincronizados por Azure AD (Read-Only) */}
                    {(draft.adLinkedGroups ?? []).length > 0 && (
                        <div className="flex flex-col gap-3">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2 flex items-center gap-2">
                                <Layers size={14} /> Grupos sincronizados por Azure AD
                            </span>
                            <span className="text-xs text-text-muted font-sans -mt-1">El usuario pertenece a estos grupos a través de su cuenta institucional.</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {(draft.adLinkedGroups ?? []).map((g) => (
                                    <SelectedItem key={g.id} title={g.name} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Bloque: Grupos de directorio Azure AD (Read-Only) */}
                    {draft.source === "ad" && (draft.adGroups ?? []).length > 0 && (
                        <div className="flex flex-col gap-3">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2 flex items-center gap-2">
                                <Layers size={14} /> Grupos de directorio Azure AD
                            </span>
                            <span className="text-xs text-text-muted font-sans -mt-1">Grupos del directorio institucional a los que pertenece esta cuenta.</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {(draft.adGroups ?? []).map((g) => (
                                    <Badge key={g.id} label={g.name} variant="blue" />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Bloque: Relaciones Familiares (Alumno o Familia) */}
                    {(isStudent || isFamily) && (
                        <div className="flex flex-col gap-3 mt-2">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2 flex items-center gap-2">
                                <User size={14} /> {isStudent ? "Familiares Legales" : "Alumnos a cargo"}
                            </span>
                            <div className="flex flex-col sm:flex-row gap-2 relative z-30">
                                <div className="w-full sm:w-1/3">
                                    <SelectInput value={pendingRelType} onChange={(e) => setPendingRelType(e.target.value)} options={availableRelationTypes} />
                                </div>
                                <div className="w-full sm:w-2/3">
                                    <AsyncSelect placeholder={isStudent ? "Buscar familiar..." : "Buscar alumno..."} loadOptions={isStudent ? loadGuardians! : loadStudents!} value="" onChange={isStudent ? handleGuardianSelect : handleStudentSelect} />
                                </div>
                            </div>
                            <div className="flex flex-col gap-2 mt-1 max-h-60 overflow-y-auto pr-1">
                                {isStudent ? (
                                    (draft.guardians ?? []).length > 0 ? (
                                        (draft.guardians ?? []).map((guardian) => (
                                            <SelectedItem key={guardian.id} title={guardian.name} subtitle={guardian.email} badge={<Badge label={relTypeLabel(guardian.relationTypeId)} variant="gray" withDot={false} />} onRemove={() => removeGuardian(guardian.id)} />
                                        ))
                                    ) : <span className="text-sm text-text-muted italic font-sans px-1">Sin familiares asignados.</span>
                                ) : (
                                    (draft.students ?? []).length > 0 ? (
                                        (draft.students ?? []).map((student) => (
                                            <SelectedItem key={student.id} title={student.name} subtitle={student.email} badge={<Badge label={relTypeLabel(student.relationTypeId)} variant="gray" withDot={false} />} onRemove={() => removeStudent(student.id)} />
                                        ))
                                    ) : <span className="text-sm text-text-muted italic font-sans px-1">Sin alumnos a cargo.</span>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Tab Colecciones (Solo Alumnos, Read-Only) ── */}
            {activeTab === "collections" && (
                <div className="flex flex-col gap-6">
                    {!colsLoaded ? (
                        <div className="py-12 flex items-center justify-center gap-2 text-text-muted">
                            <Loader2 size={16} className="animate-spin" />
                            <span className="text-sm font-sans">Cargando progreso...</span>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            <div className="flex flex-col gap-3">
                                <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2">
                                    Por grupo
                                </span>
                                {groupCols.length === 0 ? (
                                    <p className="text-sm text-text-muted italic font-sans px-1">Sin colecciones de grupo</p>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        {groupCols.map((c) => (
                                            <div key={c.id} className="flex flex-col gap-1 px-4 py-3 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                                <div className="flex items-center gap-2">
                                                    <BookOpen size={14} className="text-text-muted" />
                                                    <span className="text-sm font-bold text-text-main truncate font-sans">{c.name}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs text-text-muted font-sans truncate pr-2">{c.groupName}</span>
                                                    {c.dueDate && (
                                                        <span className="text-[10px] font-bold text-state-warning bg-state-warning-subtle px-2 py-0.5 rounded uppercase tracking-wider">
                                                            {new Date(c.dueDate).toLocaleDateString("es-ES")}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2">
                                    Individuales
                                </span>
                                {individualCols.length === 0 ? (
                                    <p className="text-sm text-text-muted italic font-sans px-1">Sin colecciones individuales</p>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        {individualCols.map((c) => (
                                            <div key={c.id} className="flex flex-col gap-1 px-4 py-3 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-brand-primary/20 shadow-sm border-l-4 border-l-brand-primary">
                                                <span className="text-sm font-bold text-text-main truncate font-sans">{c.name}</span>
                                                {c.dueDate && (
                                                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-state-warning tracking-wider uppercase mt-1">
                                                        <CalendarClock size={12} /> {new Date(c.dueDate).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            
                        </div>
                    )}
                </div>
            )}
        </SlideOver>
    );
};
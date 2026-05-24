import React, { useState, useEffect } from "react";
import { CalendarClock, Trash2, Send, Clock } from "lucide-react";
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
    dni?: string;
    status?: "active" | "inactive" | "pending";
    invitationExpiresAt?: string | null;
    roleId: string;
    roleSlug?: string;
    source: "local" | "ad";
    groups: { id: string; name: string }[];
    managedGroups?: { id: string; name: string }[];
    tutors?: {
        id: string;
        name: string;
        email?: string;
        relationTypeId?: string;
    }[];
    students?: {
        id: string;
        name: string;
        email?: string;
        relationTypeId?: string;
    }[];
}

interface RoleOption {
    value: string;
    label: string;
}

interface UserSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    user: UserSlideOverData;
    availableRoles: RoleOption[];
    availableRelationTypes: RoleOption[];
    loadGroups: (query: string) => Promise<AsyncOption[]>;
    loadTutors?: (query: string) => Promise<AsyncOption[]>;
    loadStudents?: (query: string) => Promise<AsyncOption[]>;
    canManageAssignments?: boolean;
    canViewCollections?: boolean;
    onSave: (data: UserSlideOverData) => void;
    onDelete?: (id: string) => void;
    onResendInvitation?: (id: string) => Promise<void>;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const UserSlideOver: React.FC<UserSlideOverProps> = ({
    isOpen,
    onClose,
    user,
    availableRoles,
    availableRelationTypes,
    loadGroups,
    loadTutors,
    loadStudents,
    canManageAssignments = true,
    canViewCollections = true,
    onSave,
    onDelete,
    onResendInvitation,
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
            .then(
                (data: {
                    groupCollections: CollectionEntry[];
                    individualCollections: CollectionEntry[];
                }) => {
                    setGroupCols(data.groupCollections);
                    setIndividualCols(data.individualCollections);
                    setColsLoaded(true);
                },
            );
    }, [activeTab, colsLoaded, user.id]);

    const activeRoleSlug =
        availableRoles.find((r) => r.value === draft.roleId)?.value ??
        draft.roleSlug ??
        "";

    const isStudent = activeRoleSlug === "student";
    const isTutor = activeRoleSlug === "family";

    const tabs = [
        { label: "General", value: "general" },
        ...(canManageAssignments
            ? [{ label: "Asignaciones", value: "assignments" }]
            : []),
        ...(isStudent && canViewCollections
            ? [{ label: "Colecciones", value: "collections" }]
            : []),
    ];

    // ── Grupos ──
    const removeGroup = (groupId: string) =>
        setDraft((prev) => ({
            ...prev,
            groups: prev.groups.filter((g) => g.id !== groupId),
        }));

    const handleGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.groups.some((g) => g.id === value))
            return;
        setDraft((prev) => ({
            ...prev,
            groups: [...prev.groups, { id: value, name: option.label }],
        }));
    };

    // ── Grupos administrados (profesor) ──
    const removeManagedGroup = (groupId: string) =>
        setDraft((prev) => ({
            ...prev,
            managedGroups: (prev.managedGroups ?? []).filter(
                (g) => g.id !== groupId,
            ),
        }));

    const handleManagedGroupSelect = (value: string, option?: AsyncOption) => {
        if (
            !value ||
            !option ||
            (draft.managedGroups ?? []).some((g) => g.id === value)
        )
            return;
        setDraft((prev) => ({
            ...prev,
            managedGroups: [
                ...(prev.managedGroups ?? []),
                { id: value, name: option.label },
            ],
        }));
    };

    // ── Tutores (alumno) ──
    const removeTutor = (tutorId: string) =>
        setDraft((prev) => ({
            ...prev,
            tutors: (prev.tutors ?? []).filter((t) => t.id !== tutorId),
        }));

    const handleTutorSelect = (value: string, option?: AsyncOption) => {
        if (
            !value ||
            !option ||
            (draft.tutors ?? []).some((t) => t.id === value)
        )
            return;
        setDraft((prev) => ({
            ...prev,
            tutors: [
                ...(prev.tutors ?? []),
                {
                    id: value,
                    name: option.label,
                    email: option.meta?.email
                        ? String(option.meta.email)
                        : undefined,
                    relationTypeId: pendingRelType,
                },
            ],
        }));
    };

    // ── Alumnos (tutor) ──
    const removeStudent = (studentId: string) =>
        setDraft((prev) => ({
            ...prev,
            students: (prev.students ?? []).filter((s) => s.id !== studentId),
        }));

    const handleStudentSelect = (value: string, option?: AsyncOption) => {
        if (
            !value ||
            !option ||
            (draft.students ?? []).some((s) => s.id === value)
        )
            return;
        setDraft((prev) => ({
            ...prev,
            students: [
                ...(prev.students ?? []),
                {
                    id: value,
                    name: option.label,
                    email: option.meta?.email
                        ? String(option.meta.email)
                        : undefined,
                    relationTypeId: pendingRelType,
                },
            ],
        }));
    };

    const handleSave = () => {
        onSave(draft);
        onClose();
    };

    const handleResend = async () => {
        if (!onResendInvitation || resendLoading) return;
        setResendLoading(true);
        try {
            await onResendInvitation(user.id);
            setResendDone(true);
        } finally {
            setResendLoading(false);
        }
    };

    const relTypeLabel = (id?: string) =>
        availableRelationTypes.find((r) => r.value === id)?.label ?? id ?? "—";

    // ── Badge de estado ──
    const statusBadge = () => {
        switch (draft.status) {
            case "active":   return <Badge label="Activo"     variant="green"  />;
            case "inactive": return <Badge label="Inactivo"   variant="gray"   />;
            case "pending":  return <Badge label="Pendiente"  variant="yellow" />;
            default:         return null;
        }
    };

    const isPendingLocal =
        draft.status === "pending" && draft.source === "local";

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo usuario"}
            description={draft.email || "Gestión de usuario en ensō"}
            width="lg"
            headerTabs={
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as UserTab)}
                />
            }
            footer={
                <div className="flex justify-between w-full gap-2">
                    <Button
                        variant="danger-icon"
                        icon={<Trash2 size={16} />}
                        aria-label="Eliminar"
                        onClick={() => onDelete?.(user.id)}
                    />
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button onClick={handleSave}>Guardar cambios</Button>
                    </div>
                </div>
            }
        >
            {/* ── Tab General ── */}
            {activeTab === "general" && (
                <div className="flex flex-col gap-6">

                    {/* Bloque de Información Personal */}
                    <div className="flex flex-col gap-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput
                                label="Nombre"
                                value={draft.name}
                                onChange={(e) =>
                                    setDraft({ ...draft, name: e.target.value })
                                }
                            />
                            <TextInput
                                label="Primer apellido"
                                value={draft.last_name_1 ?? ""}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        last_name_1: e.target.value,
                                    })
                                }
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput
                                label="Segundo apellido"
                                value={draft.last_name_2 ?? ""}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        last_name_2: e.target.value,
                                    })
                                }
                            />
                            <TextInput
                                label="DNI / Documento"
                                value={draft.dni ?? ""}
                                onChange={(e) =>
                                    setDraft({ ...draft, dni: e.target.value })
                                }
                                placeholder="Ej: 12345678A"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextInput
                                label="Email"
                                value={draft.email}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        email: e.target.value,
                                    })
                                }
                            />
                            <TextInput
                                label="Teléfono"
                                value={draft.phone_number ?? ""}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        phone_number: e.target.value,
                                    })
                                }
                                placeholder="Ej: 600 111 222"
                            />
                        </div>

                        {/* Estado */}
                        {draft.status && (
                            <div className="flex items-center gap-3 px-4 py-3 bg-bg-app rounded-lg outline-1 -outline-offset-1 outline-border-line w-fit">
                                <span className="text-sm font-semibold text-text-muted font-sans">
                                    Estado:
                                </span>
                                {statusBadge()}
                            </div>
                        )}

                        {/* ── Banner de invitación pendiente ── */}
                        {isPendingLocal && (
                            <div className="flex flex-col gap-3 px-4 py-4 rounded-xl bg-state-warning-subtle border border-state-warning/30">
                                <div className="flex items-start gap-3">
                                    <Send size={16} className="text-state-warning mt-0.5 shrink-0" />
                                    <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                                        <span className="text-sm font-semibold text-state-warning font-sans">
                                            Invitación pendiente de aceptar
                                        </span>
                                        <span className="text-xs text-state-warning/80 font-sans">
                                            El usuario aún no ha establecido su contraseña.
                                        </span>
                                        {draft.invitationExpiresAt && (
                                            <span className="flex items-center gap-1 text-xs text-state-warning/70 font-sans mt-0.5">
                                                <Clock size={11} />
                                                Caduca: {draft.invitationExpiresAt}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleResend}
                                    disabled={resendLoading || resendDone}
                                    className="self-start flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-all bg-state-warning/10 border border-state-warning/40 text-state-warning hover:bg-state-warning/20 disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    <Send size={12} />
                                    {resendDone
                                        ? "Invitación reenviada ✓"
                                        : resendLoading
                                        ? "Enviando…"
                                        : "Reenviar invitación"}
                                </button>
                            </div>
                        )}
                    </div>

                    {canManageAssignments && (
                        <div className="h-px w-full bg-border-line" />
                    )}

                    {/* Bloque de Rol */}
                    {canManageAssignments && (
                        <div className="flex flex-col gap-2">
                            <SelectInput
                                label="Rol en ensō"
                                value={draft.roleId}
                                onChange={(e) =>
                                    setDraft({
                                        ...draft,
                                        roleId: e.target.value,
                                    })
                                }
                                options={availableRoles}
                            />
                            <p className="text-xs text-text-muted font-sans px-1">
                                El rol determina los permisos y a qué grupos
                                puede pertenecer este usuario.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* ── Tab Asignaciones ── */}
            {activeTab === "assignments" && (
                <div className="flex flex-col gap-8">
                    {/* Grupos que administra (Solo profesores/admins) */}
                    {(activeRoleSlug === "teacher" ||
                        activeRoleSlug === "sop") && (
                        <div className="flex flex-col gap-4">
                            <div>
                                <h4 className="text-sm font-semibold text-text-main font-sans">
                                    Grupos que administra
                                </h4>
                                <p className="text-xs text-text-muted mt-0.5 font-sans">
                                    Este usuario es el tutor responsable de
                                    estos grupos.
                                </p>
                            </div>

                            <div className="z-20 relative">
                                <AsyncSelect
                                    placeholder="Buscar y asignar como responsable..."
                                    loadOptions={loadGroups}
                                    value=""
                                    onChange={handleManagedGroupSelect}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                {(draft.managedGroups ?? []).length > 0 ? (
                                    (draft.managedGroups ?? []).map((group) => (
                                        <SelectedItem
                                            key={group.id}
                                            title={group.name}
                                            onRemove={() =>
                                                removeManagedGroup(group.id)
                                            }
                                        />
                                    ))
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans py-2">
                                        No administra ningún grupo
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {(activeRoleSlug === "teacher" ||
                        activeRoleSlug === "sop") && (
                        <div className="h-px w-full bg-border-line" />
                    )}

                    {/* Grupos a los que pertenece */}
                    <div className="flex flex-col gap-4">
                        <div>
                            <h4 className="text-sm font-semibold text-text-main font-sans">
                                Membresía de grupos
                            </h4>
                            <p className="text-xs text-text-muted mt-0.5 font-sans">
                                Grupos en los que participa directamente.
                            </p>
                        </div>

                        <div className="z-10 relative">
                            <AsyncSelect
                                placeholder="Buscar y añadir a grupo..."
                                loadOptions={loadGroups}
                                value=""
                                onChange={handleGroupSelect}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            {draft.groups.length > 0 ? (
                                draft.groups.map((group) => (
                                    <SelectedItem
                                        key={group.id}
                                        title={group.name}
                                        onRemove={() => removeGroup(group.id)}
                                    />
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2">
                                    Sin grupos asignados
                                </p>
                            )}
                        </div>
                    </div>

                    {(isStudent || isTutor) && (
                        <div className="h-px w-full bg-border-line" />
                    )}

                    {/* Tutor legal (Si es alumno) */}
                    {isStudent && loadTutors && (
                        <div className="flex flex-col gap-4">
                            <div>
                                <h4 className="text-sm font-semibold text-text-main font-sans">
                                    Tutores legales
                                </h4>
                                <p className="text-xs text-text-muted mt-0.5 font-sans">
                                    Personas responsables de este alumno.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 relative z-30">
                                <div className="w-full sm:w-1/3">
                                    <SelectInput
                                        value={pendingRelType}
                                        onChange={(e) =>
                                            setPendingRelType(e.target.value)
                                        }
                                        options={availableRelationTypes}
                                    />
                                </div>
                                <div className="w-full sm:w-2/3">
                                    <AsyncSelect
                                        placeholder="Buscar y añadir tutor..."
                                        loadOptions={loadTutors}
                                        value=""
                                        onChange={handleTutorSelect}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5 mt-1">
                                {(draft.tutors ?? []).length > 0 ? (
                                    (draft.tutors ?? []).map((tutor) => (
                                        <SelectedItem
                                            key={tutor.id}
                                            title={tutor.name}
                                            subtitle={tutor.email}
                                            badge={
                                                <Badge
                                                    label={relTypeLabel(
                                                        tutor.relationTypeId,
                                                    )}
                                                    variant="gray"
                                                    withDot={false}
                                                />
                                            }
                                            onRemove={() =>
                                                removeTutor(tutor.id)
                                            }
                                        />
                                    ))
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans py-2">
                                        Sin tutores legales asignados
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Alumnos (Si es tutor legal) */}
                    {isTutor && loadStudents && (
                        <div className="flex flex-col gap-4">
                            <div>
                                <h4 className="text-sm font-semibold text-text-main font-sans">
                                    Alumnos a cargo
                                </h4>
                                <p className="text-xs text-text-muted mt-0.5 font-sans">
                                    Estudiantes bajo la responsabilidad de este
                                    usuario.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 relative z-30">
                                <div className="w-full sm:w-1/3">
                                    <SelectInput
                                        value={pendingRelType}
                                        onChange={(e) =>
                                            setPendingRelType(e.target.value)
                                        }
                                        options={availableRelationTypes}
                                    />
                                </div>
                                <div className="w-full sm:w-2/3">
                                    <AsyncSelect
                                        placeholder="Buscar y añadir alumno..."
                                        loadOptions={loadStudents}
                                        value=""
                                        onChange={handleStudentSelect}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5 mt-1">
                                {(draft.students ?? []).length > 0 ? (
                                    (draft.students ?? []).map((student) => (
                                        <SelectedItem
                                            key={student.id}
                                            title={student.name}
                                            subtitle={student.email}
                                            badge={
                                                <Badge
                                                    label={relTypeLabel(
                                                        student.relationTypeId,
                                                    )}
                                                    variant="gray"
                                                    withDot={false}
                                                />
                                            }
                                            onRemove={() =>
                                                removeStudent(student.id)
                                            }
                                        />
                                    ))
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans py-2">
                                        Sin alumnos asignados
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Colecciones (solo alumnos, read-only) ── */}
            {activeTab === "collections" && (
                <div className="flex flex-col gap-5">
                    {!colsLoaded ? (
                        <p className="text-sm text-text-muted italic py-4 text-center">
                            Cargando...
                        </p>
                    ) : (
                        <>
                            <div className="flex flex-col gap-2">
                                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                    Via grupo
                                </span>
                                {groupCols.length === 0 ? (
                                    <p className="text-sm text-text-muted italic py-2">
                                        Sin colecciones de grupo
                                    </p>
                                ) : (
                                    groupCols.map((c) => (
                                        <div
                                            key={c.id}
                                            className="flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg border border-border-line gap-3"
                                        >
                                            <div className="flex flex-col min-w-0 flex-1">
                                                <span className="text-sm font-semibold text-text-main truncate">
                                                    {c.name}
                                                </span>
                                                <span className="text-xs text-text-muted">
                                                    {c.groupName}
                                                </span>
                                            </div>
                                            {c.dueDate && (
                                                <span className="flex items-center gap-1 text-xs text-text-muted shrink-0">
                                                    <CalendarClock size={11} />
                                                    {new Date(
                                                        c.dueDate,
                                                    ).toLocaleDateString(
                                                        "es-ES",
                                                        {
                                                            day: "numeric",
                                                            month: "short",
                                                        },
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                            <div className="h-px w-full bg-border-line" />
                            <div className="flex flex-col gap-2">
                                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                    Individuales
                                </span>
                                {individualCols.length === 0 ? (
                                    <p className="text-sm text-text-muted italic py-2">
                                        Sin colecciones individuales
                                    </p>
                                ) : (
                                    individualCols.map((c) => (
                                        <div
                                            key={c.id}
                                            className="flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg border border-border-line gap-3"
                                        >
                                            <div className="flex flex-col min-w-0 flex-1">
                                                <span className="text-sm font-semibold text-text-main truncate">
                                                    {c.name}
                                                </span>
                                                {c.dueDate && (
                                                    <span className="flex items-center gap-1 text-xs text-text-muted mt-0.5">
                                                        <CalendarClock
                                                            size={11}
                                                        />
                                                        {new Date(
                                                            c.dueDate,
                                                        ).toLocaleString(
                                                            "es-ES",
                                                            {
                                                                day: "numeric",
                                                                month: "short",
                                                                year: "numeric",
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            },
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </SlideOver>
    );
};

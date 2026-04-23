import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { Tabs } from '../shared/Tabs';
import { TextInput } from '../ui/TextInput';
import { SelectInput } from '../shared/SelectInput';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type UserTab = 'info' | 'role' | 'groups' | 'tutor';

export interface UserSlideOverData {
    id: string;
    name: string;
    email: string;
    status: 'active' | 'inactive';
    roleId: string;
    roleSlug?: string;
    source: 'local' | 'ad';
    dni?: string;
    location?: string;
    groups: { id: string; name: string }[];
    managedGroups?: { id: string; name: string }[];
    tutors?: { id: string; name: string; email?: string; relationTypeId?: string }[];
    students?: { id: string; name: string; email?: string; relationTypeId?: string }[];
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
    onSave: (data: UserSlideOverData) => void;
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
    onSave,
}) => {
    const [activeTab, setActiveTab]       = useState<UserTab>('info');
    const [draft, setDraft]               = useState<UserSlideOverData>(user);
    const [pendingRelType, setPendingRelType] = useState('');

    React.useEffect(() => {
        setDraft(user);
        setActiveTab('info');
        setPendingRelType(availableRelationTypes[0]?.value ?? '');
    }, [user.id, isOpen]);

    // Deriva el slug del rol activo desde availableRoles usando roleId.
    const activeRoleSlug =
        availableRoles.find(r => r.value === draft.roleId)?.value
        ?? draft.roleSlug
        ?? '';

    const isLocal   = draft.source === 'local';
    const isStudent = activeRoleSlug === 'student';
    const isTutor   = activeRoleSlug === 'tutor';

    const tabs = [
        { label: 'Info', value: 'info' },
        ...(canManageAssignments ? [
            { label: 'Rol',    value: 'role'   },
            { label: 'Grupos', value: 'groups' },
        ] : []),
        ...(canManageAssignments && (isStudent || isTutor) ? [
            { label: isStudent ? 'Tutor legal' : 'Alumnos', value: 'tutor' },
        ] : []),
    ];

    // ── Grupos ──
    const removeGroup = (groupId: string) =>
        setDraft(prev => ({ ...prev, groups: prev.groups.filter(g => g.id !== groupId) }));

    const handleGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.groups.some(g => g.id === value)) return;
        setDraft(prev => ({ ...prev, groups: [...prev.groups, { id: value, name: option.label }] }));
    };

    // ── Grupos administrados (profesor) ──
    const removeManagedGroup = (groupId: string) =>
        setDraft(prev => ({ ...prev, managedGroups: (prev.managedGroups ?? []).filter(g => g.id !== groupId) }));

    const handleManagedGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.managedGroups ?? []).some(g => g.id === value)) return;
        setDraft(prev => ({ ...prev, managedGroups: [...(prev.managedGroups ?? []), { id: value, name: option.label }] }));
    };

    // ── Tutores (alumno) ──
    const removeTutor = (tutorId: string) =>
        setDraft(prev => ({ ...prev, tutors: (prev.tutors ?? []).filter(t => t.id !== tutorId) }));

    const handleTutorSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.tutors ?? []).some(t => t.id === value)) return;
        setDraft(prev => ({
            ...prev,
            tutors: [...(prev.tutors ?? []), {
                id: value,
                name: option.label,
                email: option.meta?.email ? String(option.meta.email) : undefined,
                relationTypeId: pendingRelType,
            }],
        }));
    };

    // ── Alumnos (tutor) ──
    const removeStudent = (studentId: string) =>
        setDraft(prev => ({ ...prev, students: (prev.students ?? []).filter(s => s.id !== studentId) }));

    const handleStudentSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || (draft.students ?? []).some(s => s.id === value)) return;
        setDraft(prev => ({
            ...prev,
            students: [...(prev.students ?? []), {
                id: value,
                name: option.label,
                email: option.meta?.email ? String(option.meta.email) : undefined,
                relationTypeId: pendingRelType,
            }],
        }));
    };

    const handleSave = () => { onSave(draft); onClose(); };

    const relTypeLabel = (id?: string) =>
        availableRelationTypes.find(r => r.value === id)?.label ?? id ?? '—';

    // ── Lista de asignaciones ──
    const AssignmentList = ({
        items,
        onRemove,
        emptyText,
    }: {
        items: { id: string; name: string; email?: string; relationTypeId?: string }[];
        onRemove: (id: string) => void;
        emptyText: string;
    }) => (
        <>
            {items.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                    {items.map(item => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card border border-border-line"
                        >
                            <div className="flex flex-col gap-0.5 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-text-muted font-mono shrink-0">#{item.id}</span>
                                    <span className="text-sm font-medium text-text-main truncate">{item.name}</span>
                                </div>
                                {item.email && (
                                    <span className="text-xs text-text-muted truncate">{item.email}</span>
                                )}
                                <span className="text-xs text-text-muted">{relTypeLabel(item.relationTypeId)}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => onRemove(item.id)}
                                className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1 shrink-0"
                            >
                                Quitar
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-text-muted italic">{emptyText}</p>
            )}
        </>
    );

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name}
            description={draft.email}
            width="lg"
            headerTabs={
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={v => setActiveTab(v as UserTab)}
                />
            }
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                    <Button onClick={handleSave}>Guardar cambios</Button>
                </>
            }
        >
            {/* ── Tab Info ── */}
            {activeTab === 'info' && (
                <div className="flex flex-col gap-5 bg-bg-card p-6 rounded-lg outline-1 -outline-offset-1 outline-border-line shadow-sm">
                    <TextInput
                        label="Nombre"
                        value={draft.name}
                        onChange={e => setDraft({ ...draft, name: e.target.value })}
                    />
                    <TextInput
                        label="Email"
                        value={draft.email}
                        onChange={e => setDraft({ ...draft, email: e.target.value })}
                    />
                    <SelectInput
                        label="Estado"
                        value={draft.status}
                        onChange={e => setDraft({ ...draft, status: e.target.value as 'active' | 'inactive' })}
                        options={[
                            { value: 'active',   label: 'Activo'   },
                            { value: 'inactive', label: 'Inactivo' },
                        ]}
                    />
                    {isLocal && (
                        <>
                            <TextInput
                                label="DNI"
                                value={draft.dni ?? ''}
                                onChange={e => setDraft({ ...draft, dni: e.target.value })}
                                placeholder="Ej: 12345678A"
                            />
                            <TextInput
                                label="Ubicación"
                                value={draft.location ?? ''}
                                onChange={e => setDraft({ ...draft, location: e.target.value })}
                                placeholder="Ej: Aula 3B"
                            />
                        </>
                    )}
                </div>
            )}

            {/* ── Tab Rol ── */}
            {activeTab === 'role' && (
                <div className="flex flex-col gap-5 bg-bg-card p-6 rounded-lg outline outline-1 -outline-offset-1 outline-border-line shadow-sm">
                    <p className="text-sm text-text-muted">
                        Selecciona el rol que tendrá este usuario en ensō.
                    </p>
                    <div className="flex flex-col gap-2">
                        {availableRoles.map(role => (
                            <label
                                key={role.value}
                                className={`
                                    flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer
                                    outline -outline-offset-1 transition-colors
                                    ${draft.roleId === role.value
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-card outline-border-line hover:bg-bg-app'
                                    }
                                `}
                            >
                                <input
                                    type="radio"
                                    name="user-role"
                                    value={role.value}
                                    checked={draft.roleId === role.value}
                                    onChange={() => setDraft({ ...draft, roleId: role.value })}
                                    className="accent-brand-primary"
                                />
                                <span className="text-sm font-medium text-text-main">{role.label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Tab Grupos ── */}
            {activeTab === 'groups' && (
                <div className="flex flex-col gap-5 bg-bg-card p-6 rounded-lg outline outline-1 -outline-offset-1 outline-border-line shadow-sm">

                    {/* Grupos que administra — solo profesor */}
                    {activeRoleSlug === 'teacher' && (
                        <div className="flex flex-col gap-5">
                            <div>
                                <p className="text-sm font-semibold text-text-main">Grupos que administra</p>
                                <p className="text-xs text-text-muted mt-0.5">Este profesor es el responsable de estos grupos.</p>
                            </div>
                            <AsyncSelect
                                label="Asignar como responsable"
                                placeholder="Buscar grupo por nombre..."
                                loadOptions={loadGroups}
                                value=""
                                onChange={handleManagedGroupSelect}
                            />
                            <div className="flex flex-col gap-2">
                                <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                    Responsable de ({(draft.managedGroups ?? []).length})
                                </p>
                                <AssignmentList
                                    items={draft.managedGroups ?? []}
                                    onRemove={removeManagedGroup}
                                    emptyText="No es responsable de ningún grupo"
                                />
                            </div>
                        </div>
                    )}

                    {/* Separador visual si es profesor */}
                    {activeRoleSlug === 'teacher' && (
                        <div className="border-t border-border-line" />
                    )}

                    {/* Grupos a los que pertenece */}
                        <div className="flex flex-col gap-5">
                        {activeRoleSlug === 'teacher' && (
                            <div>
                                <p className="text-sm font-semibold text-text-main">Grupos a los que pertenece</p>
                                <p className="text-xs text-text-muted mt-0.5">Grupos de los que este usuario es miembro.</p>
                            </div>
                        )}
                        <AsyncSelect
                            label="Añadir a grupo"
                            placeholder="Buscar grupo por nombre..."
                            loadOptions={loadGroups}
                            value=""
                            onChange={handleGroupSelect}
                        />
                        <div className="flex flex-col gap-2">
                            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                Miembro de ({draft.groups.length})
                            </p>
                            <AssignmentList
                                items={draft.groups}
                                onRemove={removeGroup}
                                emptyText="Sin grupos asignados"
                            />
                        </div>
                    </div>

                </div>
            )}

            {/* ── Tab Tutor legal (alumno) ── */}
            {activeTab === 'tutor' && isStudent && loadTutors && (
                <div className="flex flex-col gap-5 bg-bg-card p-6 rounded-lg outline outline-1 -outline-offset-1 outline-border-line shadow-sm">
                    <SelectInput
                        label="Tipo de relación"
                        value={pendingRelType}
                        onChange={e => setPendingRelType(e.target.value)}
                        options={availableRelationTypes}
                        placeholder="Selecciona tipo..."
                    />
                    <AsyncSelect
                        label="Añadir tutor legal"
                        placeholder="Buscar tutor por nombre..."
                        loadOptions={loadTutors}
                        value=""
                        onChange={handleTutorSelect}
                    />
                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Tutores asignados ({(draft.tutors ?? []).length})
                        </p>
                        <AssignmentList
                            items={draft.tutors ?? []}
                            onRemove={removeTutor}
                            emptyText="Sin tutores asignados"
                        />
                    </div>
                </div>
            )}

            {/* ── Tab Alumnos (tutor legal) ── */}
            {activeTab === 'tutor' && isTutor && loadStudents && (
                <div className="flex flex-col gap-5 bg-bg-card p-6 rounded-lg outline outline-1 -outline-offset-1 outline-border-line shadow-sm">
                    <SelectInput
                        label="Tipo de relación"
                        value={pendingRelType}
                        onChange={e => setPendingRelType(e.target.value)}
                        options={availableRelationTypes}
                        placeholder="Selecciona tipo..."
                    />
                    <AsyncSelect
                        label="Añadir alumno"
                        placeholder="Buscar alumno por nombre..."
                        loadOptions={loadStudents}
                        value=""
                        onChange={handleStudentSelect}
                    />
                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Alumnos asignados ({(draft.students ?? []).length})
                        </p>
                        <AssignmentList
                            items={draft.students ?? []}
                            onRemove={removeStudent}
                            emptyText="Sin alumnos asignados"
                        />
                    </div>
                </div>
            )}

        </SlideOver>
    );
};

import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { Tabs } from '../shared/Tabs';
import { TextInput } from '../ui/TextInput';
import { SelectInput } from '../shared/SelectInput';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type GroupTab = 'info' | 'members' | 'role';

export interface GroupSlideOverData {
    id: string;
    name: string;
    stage: 'eso' | 'fp' | 'brand';
    year: string;
    tutorIds: string[];
    tutors: { id: string; name: string }[];
    members: { id: string; name: string; email: string }[];
    roleId: string;
    roleName: string;
    source: 'local' | 'ad';
}

interface RoleOption  { value: string; label: string; }
interface TutorOption { value: string; label: string; }

interface GroupSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    group: GroupSlideOverData;
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    onSave: (data: GroupSlideOverData) => void;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const GroupSlideOver: React.FC<GroupSlideOverProps> = ({
    isOpen,
    onClose,
    group,
    availableRoles,
    availableTutors,
    loadUsers,
    onSave,
}) => {
    const [activeTab, setActiveTab] = useState<GroupTab>('info');
    const [draft, setDraft]         = useState<GroupSlideOverData>(group);

    const isAdGroup = group.source === 'ad';

    React.useEffect(() => {
        setDraft(group);
        setActiveTab('info');
    }, [group.id, isOpen]);

    const tabs = [
        { label: 'Info',     value: 'info'    },
        { label: 'Miembros', value: 'members' },
        { label: 'Rol',      value: 'role'    },
    ];

    // ── Tutores ───────────────────────────────────────────────────────────────

    const addTutor = (value: string) => {
        if (!value || draft.tutorIds.includes(value)) return;
        const option = availableTutors.find((t) => t.value === value);
        if (!option) return;
        setDraft((prev) => ({
            ...prev,
            tutorIds: [...prev.tutorIds, value],
            tutors:   [...prev.tutors, { id: value, name: option.label }],
        }));
    };

    const removeTutor = (id: string) => {
        setDraft((prev) => ({
            ...prev,
            tutorIds: prev.tutorIds.filter((tid) => tid !== id),
            tutors:   prev.tutors.filter((t) => t.id !== id),
        }));
    };

    const unselectedTutors = availableTutors.filter((t) => !draft.tutorIds.includes(t.value));

    // ── Miembros ──────────────────────────────────────────────────────────────

    const removeMember = (userId: string) => {
        setDraft((prev) => ({
            ...prev,
            members: prev.members.filter((m) => m.id !== userId),
        }));
    };

    const handleUserSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        if (draft.members.some((m) => m.id === value)) return;
        setDraft((prev) => ({
            ...prev,
            members: [...prev.members, {
                id:    value,
                name:  option.label,
                email: (option.meta?.email as string) ?? '',
            }],
        }));
    };

    const handleSave = () => {
        onSave(draft);
        onClose();
    };

    const adBanner = (
        <div className="px-4 py-3 bg-state-info-subtle rounded-lg text-sm text-state-info">
            Este grupo se sincroniza desde Azure AD y es de solo lectura.
        </div>
    );

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2">
                    <span>{draft.name}</span>
                    {isAdGroup && <Badge label="Azure AD" variant="blue" withDot={false} />}
                </div>
            }
            description={isAdGroup ? 'Sincronizado desde Azure AD — solo lectura' : 'Grupo propio de ensō'}
            width="lg"
            headerTabs={
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as GroupTab)}
                />
            }
            footer={
                !isAdGroup ? (
                    <>
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave}>Guardar cambios</Button>
                    </>
                ) : (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                )
            }
        >

            {/* ── Tab Info ── */}
            {activeTab === 'info' && (
                <div className="flex flex-col gap-5">
                    {isAdGroup && adBanner}

                    <TextInput
                        label="Nombre del grupo"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        disabled={isAdGroup}
                    />

                    <SelectInput
                        label="Etapa"
                        value={draft.stage}
                        onChange={(e) => setDraft({ ...draft, stage: e.target.value as GroupSlideOverData['stage'] })}
                        options={[
                            { value: 'eso',   label: 'ESO'   },
                            { value: 'fp',    label: 'FP'    },
                            { value: 'brand', label: 'Brand' },
                        ]}
                        disabled={isAdGroup}
                    />

                    <TextInput
                        label="Año académico"
                        value={draft.year}
                        placeholder="ej: 2024/2025"
                        onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                        disabled={isAdGroup}
                    />

                    {/* ── Tutores responsables (múltiple) ── */}
                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Tutores responsables ({draft.tutors.length})
                        </span>

                        {!isAdGroup && unselectedTutors.length > 0 && (
                            <SelectInput
                                placeholder="Añadir responsable..."
                                value=""
                                options={unselectedTutors}
                                onChange={(e) => addTutor(e.target.value)}
                            />
                        )}

                        <div className="flex flex-col gap-1.5">
                            {draft.tutors.length > 0 ? (
                                draft.tutors.map((tutor) => (
                                    <div
                                        key={tutor.id}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card border border-border-line"
                                    >
                                        <span className="text-sm font-medium text-text-main truncate">
                                            {tutor.name}
                                        </span>
                                        {!isAdGroup && (
                                            <button
                                                type="button"
                                                onClick={() => removeTutor(tutor.id)}
                                                className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1 shrink-0"
                                            >
                                                Quitar
                                            </button>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic">Sin responsables asignados</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Miembros ── */}
            {activeTab === 'members' && (
                <div className="flex flex-col gap-5">
                    {isAdGroup && adBanner}

                    {!isAdGroup && (
                        <AsyncSelect
                            label="Añadir miembro"
                            placeholder="Buscar usuario por nombre o email..."
                            loadOptions={loadUsers}
                            value=""
                            onChange={handleUserSelect}
                        />
                    )}

                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Miembros ({draft.members.length})
                        </p>
                        <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto">
                            {draft.members.length > 0 ? (
                                draft.members.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card border border-border-line"
                                    >
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-sm font-medium text-text-main truncate">
                                                {member.name}
                                            </span>
                                            <span className="text-xs text-text-muted truncate">
                                                {member.email}
                                            </span>
                                        </div>
                                        {!isAdGroup && (
                                            <button
                                                type="button"
                                                onClick={() => removeMember(member.id)}
                                                className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1 shrink-0"
                                            >
                                                Quitar
                                            </button>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic">Sin miembros</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Rol ── */}
            {activeTab === 'role' && (
                <div className="flex flex-col gap-3">
                    {isAdGroup && adBanner}
                    <p className="text-sm text-text-muted">
                        Selecciona el rol que tendrán los miembros de este grupo en ensō.
                    </p>
                    <div className="flex flex-col gap-2">
                        {availableRoles.map((role) => (
                            <label
                                key={role.value}
                                className={`
                                    flex items-center gap-3 px-4 py-3 rounded-lg
                                    outline -outline-offset-1 transition-colors
                                    ${isAdGroup ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
                                    ${draft.roleId === role.value
                                        ? 'bg-brand-surface outline-brand-primary'
                                        : 'bg-bg-card outline-border-line hover:bg-bg-app'
                                    }
                                `}
                            >
                                <input
                                    type="radio"
                                    name="group-role"
                                    value={role.value}
                                    checked={draft.roleId === role.value}
                                    onChange={() => !isAdGroup && setDraft({ ...draft, roleId: role.value })}
                                    disabled={isAdGroup}
                                    className="accent-brand-primary"
                                />
                                <span className="text-sm font-medium text-text-main">
                                    {role.label}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>
            )}

        </SlideOver>
    );
};

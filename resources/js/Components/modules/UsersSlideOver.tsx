import React, { useState } from 'react';
import { SlideOver } from '../ui/SlideOver';
import { Tabs } from '../shared/Tabs';
import { TextInput } from '../ui/TextInput';
import { SelectInput } from '../shared/SelectInput';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AsyncSelect, AsyncOption } from '../shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type UserTab = 'info' | 'role' | 'groups';

export interface UserSlideOverData {
    id: string;
    name: string;
    email: string;
    status: 'active' | 'inactive';
    roleId: string;
    groups: { id: string; name: string }[];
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
    /** Búsqueda asíncrona de grupos — debe devolver AsyncOption[] */
    loadGroups: (query: string) => Promise<AsyncOption[]>;
    /** Si false, oculta tabs Rol y Grupos (ej: SOP/Tutor solo editan info básica) */
    canManageAssignments?: boolean;
    onSave: (data: UserSlideOverData) => void;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const UserSlideOver: React.FC<UserSlideOverProps> = ({
    isOpen,
    onClose,
    user,
    availableRoles,
    loadGroups,
    canManageAssignments = true,
    onSave,
}) => {
    const [activeTab, setActiveTab] = useState<UserTab>('info');
    const [draft, setDraft]         = useState<UserSlideOverData>(user);

    React.useEffect(() => {
        setDraft(user);
        setActiveTab('info');
    }, [user.id, isOpen]);

    const tabs = [
        { label: 'Info', value: 'info' },
        ...(canManageAssignments ? [
            { label: 'Rol',    value: 'role'   },
            { label: 'Grupos', value: 'groups' },
        ] : []),
    ];

    const removeGroup = (groupId: string) => {
        setDraft((prev) => ({
            ...prev,
            groups: prev.groups.filter((g) => g.id !== groupId),
        }));
    };

    const handleGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        // Evita duplicados
        if (draft.groups.some((g) => g.id === value)) return;
        setDraft((prev) => ({
            ...prev,
            groups: [...prev.groups, { id: value, name: option.label }],
        }));
    };

    const handleSave = () => {
        onSave(draft);
        onClose();
    };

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
                    onChange={(v) => setActiveTab(v as UserTab)}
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
                <div className="flex flex-col gap-5">
                    <TextInput
                        label="Nombre"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    />
                    <TextInput
                        label="Email"
                        value={draft.email}
                        onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    />
                    <SelectInput
                        label="Estado"
                        value={draft.status}
                        onChange={(e) => setDraft({ ...draft, status: e.target.value as 'active' | 'inactive' })}
                        options={[
                            { value: 'active',   label: 'Activo'   },
                            { value: 'inactive', label: 'Inactivo' },
                        ]}
                    />
                </div>
            )}

            {/* ── Tab Rol ── */}
            {activeTab === 'role' && (
                <div className="flex flex-col gap-3">
                    <p className="text-sm text-text-muted">
                        Selecciona el rol que tendrá este usuario en ensō.
                    </p>
                    <div className="flex flex-col gap-2">
                        {availableRoles.map((role) => (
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
                                <span className="text-sm font-medium text-text-main">
                                    {role.label}
                                </span>
                            </label>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Tab Grupos ── */}
            {activeTab === 'groups' && (
                <div className="flex flex-col gap-5">

                    {/* Buscador asíncrono */}
                    <AsyncSelect
                        label="Añadir grupo"
                        placeholder="Buscar grupo por nombre..."
                        loadOptions={loadGroups}
                        value=""
                        onChange={handleGroupSelect}
                    />

                    {/* Grupos asignados */}
                    <div className="flex flex-col gap-2">
                        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                            Asignados ({draft.groups.length})
                        </p>
                        {draft.groups.length > 0 ? (
                            <div className="flex flex-col gap-1.5">
                                {draft.groups.map((group) => (
                                    <div
                                        key={group.id}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-card outline -outline-offset-1 outline-border-line"
                                    >
                                        <span className="text-sm font-medium text-text-main">
                                            {group.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removeGroup(group.id)}
                                            className="text-xs text-text-muted hover:text-state-error transition-colors px-2 py-1"
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic">
                                Sin grupos asignados
                            </p>
                        )}
                    </div>

                </div>
            )}

        </SlideOver>
    );
};
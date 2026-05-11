import React, { useState, useEffect } from "react";
import { SlideOver } from "../ui/SlideOver";
import { Tabs } from "../shared/Tabs";
import { TextInput } from "../ui/TextInput";
import { SelectInput } from "../shared/SelectInput";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type GroupTab = "general" | "members";

export interface GroupSlideOverData {
    id: string;
    name: string;
    tutorIds: string[];
    tutors: { id: string; name: string }[];
    members: { id: string; name: string; email: string }[];
    adGroupIds: string[];
    adGroups: { id: string; name: string }[];
    roleId: string;
    roleName: string;
    source: "local" | "ad";
}

interface RoleOption {
    value: string;
    label: string;
}
interface TutorOption {
    value: string;
    label: string;
}

interface GroupSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    group: GroupSlideOverData;
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    loadAdGroups: (query: string) => Promise<AsyncOption[]>;
    onSave?: (data: GroupSlideOverData) => void;
    readOnly?: boolean;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const GroupSlideOver: React.FC<GroupSlideOverProps> = ({
    isOpen,
    onClose,
    group,
    availableRoles,
    availableTutors,
    loadUsers,
    loadAdGroups,
    onSave,
    readOnly = false,
}) => {
    const [activeTab, setActiveTab] = useState<GroupTab>("general");
    const [draft, setDraft] = useState<GroupSlideOverData>(group);

    useEffect(() => {
        setDraft(group);
        setActiveTab("general");
    }, [group.id, isOpen]);

    const tabs = [
        { label: "General", value: "general" },
        { label: "Membresía", value: "members" },
    ];

    // ── Tutores ───────────────────────────────────────────────────────────────

    const addTutor = (value: string) => {
        if (!value || draft.tutorIds.includes(value)) return;
        const option = availableTutors.find((t) => t.value === value);
        if (!option) return;
        setDraft((prev) => ({
            ...prev,
            tutorIds: [...prev.tutorIds, value],
            tutors: [...prev.tutors, { id: value, name: option.label }],
        }));
    };

    const removeTutor = (id: string) => {
        setDraft((prev) => ({
            ...prev,
            tutorIds: prev.tutorIds.filter((tid) => tid !== id),
            tutors: prev.tutors.filter((t) => t.id !== id),
        }));
    };

    const unselectedTutors = availableTutors.filter(
        (t) => !draft.tutorIds.includes(t.value),
    );

    const handleSearchTutors = async (
        query: string,
    ): Promise<AsyncOption[]> => {
        if (!query) return unselectedTutors;
        const lowerQuery = query.toLowerCase();
        return unselectedTutors.filter((tutor) =>
            tutor.label.toLowerCase().includes(lowerQuery),
        );
    };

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
            members: [
                ...prev.members,
                {
                    id: value,
                    name: option.label,
                    email: (option.meta?.email as string) ?? "",
                },
            ],
        }));
    };

    // ── Grupos AD ─────────────────────────────────────────────────────────────

    const handleAdGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option) return;
        if (draft.adGroupIds.includes(value)) return;
        setDraft((prev) => ({
            ...prev,
            adGroupIds: [...prev.adGroupIds, value],
            adGroups: [...prev.adGroups, { id: value, name: option.label }],
        }));
    };

    const removeAdGroup = (id: string) => {
        setDraft((prev) => ({
            ...prev,
            adGroupIds: prev.adGroupIds.filter((gid) => gid !== id),
            adGroups: prev.adGroups.filter((g) => g.id !== id),
        }));
    };

    // ── Guardar ───────────────────────────────────────────────────────────────

    const handleSave = () => {
        onSave?.(draft);
        onClose();
    };

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo grupo"}
            description="Gestión del grupo de ensō"
            width="lg"
            headerTabs={
                <Tabs
                    options={tabs}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as GroupTab)}
                />
            }
            footer={
                readOnly ? (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                ) : (
                    <>
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button onClick={handleSave}>Guardar cambios</Button>
                    </>
                )
            }
        >
            {/* ── Tab General ── */}
            {activeTab === "general" && (
                <div className="flex flex-col gap-6">
                    <TextInput
                        label="Nombre del grupo"
                        value={draft.name}
                        onChange={(e) =>
                            setDraft({ ...draft, name: e.target.value })
                        }
                        disabled={readOnly}
                    />

                    {/* Rol del Grupo */}
                    <SelectInput
                        label="Rol del grupo"
                        placeholder="Selecciona un rol..."
                        options={availableRoles}
                        value={draft.roleId}
                        onChange={(e) =>
                            setDraft({ ...draft, roleId: e.target.value })
                        }
                        disabled={readOnly}
                    />

                    {/* Tutores responsables */}
                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                            Tutores responsables ({draft.tutors.length})
                        </span>

                        {!readOnly && unselectedTutors.length > 0 && (
                            <div className="mb-2 z-10 relative">
                                <AsyncSelect
                                    placeholder="Buscar y añadir responsable..."
                                    loadOptions={handleSearchTutors}
                                    value=""
                                    onChange={(value) => {
                                        if (value) addTutor(value);
                                    }}
                                />
                            </div>
                        )}

                        <div className="flex flex-col gap-1.5">
                            {draft.tutors.length > 0 ? (
                                draft.tutors.map((tutor) => (
                                    <SelectedItem
                                        key={tutor.id}
                                        title={tutor.name}
                                        onRemove={readOnly ? undefined : () => removeTutor(tutor.id)}
                                    />
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2">
                                    Sin responsables asignados
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Membresía (Grupos AD + Miembros Directos) ── */}
            {activeTab === "members" && (
                <div className="flex flex-col gap-8">
                    {/* Sección: Grupos AD */}
                    <div className="flex flex-col gap-4">
                        <div className="px-4 py-3 bg-state-info-subtle rounded-lg outline-1 -outline-offset-1 outline-border-line text-sm text-text-main font-sans">
                            Los grupos AD vinculados heredan su membresía de
                            Azure. Los usuarios de estos grupos quedarán
                            asociados automáticamente a este grupo ensō al
                            iniciar sesión.
                        </div>

                        <div className="flex flex-col gap-2">
                            {!readOnly && (
                                <AsyncSelect
                                    label={`Grupos AD vinculados (${draft.adGroups.length})`}
                                    placeholder="Buscar grupo AD por nombre..."
                                    loadOptions={loadAdGroups}
                                    value=""
                                    onChange={handleAdGroupSelect}
                                />
                            )}
                            {readOnly && (
                                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                    Grupos AD vinculados ({draft.adGroups.length})
                                </span>
                            )}

                            {draft.adGroups.length > 0 ? (
                                <div className="flex flex-col gap-1.5 mt-1">
                                    {draft.adGroups.map((adGroup) => (
                                        <SelectedItem
                                            key={adGroup.id}
                                            title={adGroup.name}
                                            badge={<Badge label="Azure AD" variant="gray" withDot={false} />}
                                            onRemove={readOnly ? undefined : () => removeAdGroup(adGroup.id)}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2">
                                    Sin grupos AD vinculados
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="h-px w-full bg-border-line" />

                    {/* Sección: Miembros Locales */}
                    <div className="flex flex-col gap-2">
                        {!readOnly && (
                            <AsyncSelect
                                label={`Miembros directos (${draft.members.length})`}
                                placeholder="Buscar usuario por nombre o email..."
                                loadOptions={loadUsers}
                                value=""
                                onChange={handleUserSelect}
                            />
                        )}
                        {readOnly && (
                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                Miembros directos ({draft.members.length})
                            </span>
                        )}

                        {draft.members.length > 0 ? (
                            <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto mt-1">
                                {draft.members.map((member) => (
                                    <SelectedItem
                                        key={member.id}
                                        title={member.name}
                                        subtitle={member.email}
                                        onRemove={readOnly ? undefined : () => removeMember(member.id)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-2">
                                Sin miembros directos asignados
                            </p>
                        )}
                    </div>
                </div>
            )}
        </SlideOver>
    );
};
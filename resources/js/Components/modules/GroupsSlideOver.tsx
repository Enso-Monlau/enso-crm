import React, { useState, useEffect } from "react";
import { SlideOver } from "../ui/SlideOver";
import { Tabs } from "../shared/Tabs";
import { TextInput } from "../ui/TextInput";
import { SelectInput } from "../shared/SelectInput";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";
import { CollectionSearch } from "../shared/CollectionSearch";
import { CollectionItem } from "../shared/CollectionItem";
import { BookOpen, Eye, Trash2, Users, GraduationCap, Database } from "lucide-react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type GroupTab = "general" | "members" | "collections";

export interface GroupSlideOverData {
    id: string;
    name: string;
    isSystem?: boolean;
    type?: string;
    teacherIds: string[];
    teachers: { id: string; name: string; roleName?: string }[];
    members: { id: string; name: string; email: string }[];
    adMembers?: { id: string; name: string; email: string }[];
    adGroupIds: string[];
    adGroups: { id: string; name: string }[];
    roleId: string;
    roleName: string;
    collectionIds?: string[];
}

interface CollectionSummary {
    id: string;
    name: string;
    dueDate: string | null;
    gamesCount: number;
}

interface RoleOption { value: string; label: string; }
interface TeacherOption { value: string; label: string; }

interface GroupSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    group: GroupSlideOverData;
    availableRoles: RoleOption[];
    availableTeachers: TeacherOption[];
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    loadAdGroups: (query: string) => Promise<AsyncOption[]>;
    onSave?: (data: GroupSlideOverData) => void;
    onViewMember?: (userId: string) => void;
    readOnly?: boolean;
    onDelete?: (id: string) => void;
    canRemoveAllTeachers?: boolean;
    canManageCollections?: boolean;
    currentUserRole?: 'admin' | 'sop';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function numericGroupId(id: string): string {
    return id.startsWith("enso-") ? id.slice(5) : id;
}

// ─── Componente principal ─────────────────────────────────────────────────────

export const GroupSlideOver: React.FC<GroupSlideOverProps> = ({
    isOpen,
    onClose,
    group,
    availableRoles,
    availableTeachers,
    loadUsers,
    loadAdGroups,
    onSave,
    onViewMember,
    readOnly = false,
    canRemoveAllTeachers = true,
    onDelete,
    canManageCollections = true,
    currentUserRole = 'admin',
}) => {
    const isAdmin = currentUserRole === 'admin';
    const isSop = currentUserRole === 'sop';

    const [activeTab, setActiveTab] = useState<GroupTab>("general");
    const [draft, setDraft] = useState<GroupSlideOverData>(group);
    const [collections, setCollections] = useState<CollectionSummary[]>([]);
    const [collectionsLoaded, setColLoaded] = useState(false);
    const [colLoading, setColLoading] = useState(false);

    const isStudentGroup = draft.roleName === "student";
    const nid = numericGroupId(draft.id);

    useEffect(() => {
        setDraft(group);
        setActiveTab("general");
        setCollections([]);
        setColLoaded(false);
    }, [group.id, isOpen, ]);

    useEffect(() => {
        if (activeTab !== "collections" || collectionsLoaded || !nid) return;
        setColLoading(true);
        fetch(`/api/groups/${nid}/collections`)
            .then((r) => r.json())
            .then((data: CollectionSummary[]) => {
                setCollections(data);
                setColLoaded(true);
                setDraft((prev) => prev.collectionIds === undefined ? { ...prev, collectionIds: data.map((c) => c.id) } : prev);
            })
            .finally(() => setColLoading(false));
    }, [activeTab, collectionsLoaded, nid]);

    const addCollection = (c: CollectionSummary) => {
        if (collections.some((x) => x.id === c.id)) return;
        const next = [...collections, c];
        setCollections(next);
        setDraft((prev) => ({ ...prev, collectionIds: next.map((x) => x.id) }));
    };

    const removeCollection = (id: string) => {
        const next = collections.filter((c) => c.id !== id);
        setCollections(next);
        setDraft((prev) => ({ ...prev, collectionIds: next.map((x) => x.id) }));
    };

    const canRemoveTeacher = (t: { roleName?: string }) => {
        if (canRemoveAllTeachers) return true;
        return (t.roleName?.toLowerCase() ?? "") === "teacher";
    };

    const addTeacher = (value: string) => {
        if (!value || draft.teacherIds.includes(value)) return;
        const option = availableTeachers.find((t) => t.value === value);
        if (!option) return;
        setDraft((prev) => ({
            ...prev,
            teacherIds: [...prev.teacherIds, value],
            teachers: [...prev.teachers, { id: value, name: option.label }],
        }));
    };

    const removeTeacher = (id: string) =>
        setDraft((prev) => ({
            ...prev,
            teacherIds: prev.teacherIds.filter((t) => t !== id),
            teachers: prev.teachers.filter((t) => t.id !== id),
        }));

    const unselectedTeachers = availableTeachers.filter((t) => !draft.teacherIds.includes(t.value));
    const handleSearchTeachers = async (query: string): Promise<AsyncOption[]> => {
        if (!query) return unselectedTeachers;
        return unselectedTeachers.filter((t) => t.label.toLowerCase().includes(query.toLowerCase()));
    };

    const removeMember = (userId: string) => setDraft((prev) => ({ ...prev, members: prev.members.filter((m) => m.id !== userId) }));
    const handleUserSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.members.some((m) => m.id === value)) return;
        setDraft((prev) => ({ ...prev, members: [...prev.members, { id: value, name: option.label, email: (option.meta?.email as string) ?? "" }] }));
    };

    const handleAdGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.adGroupIds.includes(value)) return;
        setDraft((prev) => ({ ...prev, adGroupIds: [...prev.adGroupIds, value], adGroups: [...prev.adGroups, { id: value, name: option.label }] }));
    };

    const removeAdGroup = (id: string) => setDraft((prev) => ({ ...prev, adGroupIds: prev.adGroupIds.filter((g) => g !== id), adGroups: prev.adGroups.filter((g) => g.id !== id) }));

    const handleSave = () => { onSave?.(draft); onClose(); };

    // TABS ADAPTADAS AL MODELO MENTAL DEL USUARIO
    const tabs = [
            { label: isSop ? "Información" : "General", value: "general" },
            { label: isSop ? "Alumnos" : "Membresía", value: "members" },
            ...((isStudentGroup || isSop) && canManageCollections ? [{ label: "Colecciones", value: "collections" }] : []),
          ];

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo grupo"}
            description={"Gestión técnica de grupos y membresía"}
            width="lg"
            headerTabs={<Tabs options={tabs} value={activeTab} onChange={(v) => setActiveTab(v as GroupTab)} />}
            footer={
                readOnly ? (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                ) : (
                    <div className="flex justify-between w-full">
                        {isAdmin && onDelete && !group.isSystem ? (
                            <Button variant="danger-icon" icon={<Trash2 size={16} />} aria-label="Eliminar" onClick={() => onDelete(group.id)} />
                        ) : <div />}
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                            <Button onClick={handleSave}>Guardar cambios</Button>
                        </div>
                    </div>
                )
            }
        >
            {/* ── Tab General / Información ── */}
            {activeTab === "general" && (
                <div className="flex flex-col gap-6">
                    {/* Detalles principales */}
                    <div className="flex flex-col gap-5 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1 mb-2">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <BookOpen size={16} className="text-brand-primary" /> Detalles del Grupo
                            </span>
                        </div>
                        <TextInput
                            label="Nombre del grupo"
                            value={draft.name}
                            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                            disabled={readOnly || isSop || draft.isSystem}
                        />
                        {!draft.isSystem && (
                            <SelectInput
                                label={isAdmin ? "Tipo de entidad" : "Categoría"}
                                value={draft.type ?? ''}
                                onChange={(e) => setDraft({ ...draft, type: e.target.value || undefined })}
                                disabled={readOnly || isSop}
                                options={[
                                    { value: '', label: 'Sin especificar' },
                                    { value: 'class', label: 'Clase ordinaria' },
                                    { value: 'intervention', label: 'Grupo de intervención' },
                                    { value: 'cohort', label: 'Cohorte' },
                                    { value: 'other', label: 'Otro' },
                                ]}
                            />
                        )}
                    </div>

                    {/* Gestión de Docentes */}
                    {!draft.isSystem && (
                        <div className="flex flex-col gap-5 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                            <div className="flex flex-col gap-1">
                                <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                    <GraduationCap size={16} className="text-brand-primary" /> 
                                    {isSop ? "Profesores asignados" : "Docentes responsables"} ({draft.teachers.length})
                                </span>
                                <span className="text-xs text-text-muted font-sans">
                                    Personal docente que supervisa y tiene acceso a los datos de este grupo.
                                </span>
                            </div>

                            {!readOnly && unselectedTeachers.length > 0 && (
                                <div className="z-10 relative">
                                    <AsyncSelect
                                        placeholder="Buscar profesor por nombre..."
                                        loadOptions={handleSearchTeachers}
                                        value=""
                                        onChange={(value) => { if (value) addTeacher(value); }}
                                    />
                                </div>
                            )}

                            {draft.teachers.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                    {draft.teachers.map((teacher) => (
                                        <SelectedItem
                                            key={teacher.id}
                                            title={teacher.name}
                                            badge={teacher.roleName && teacher.roleName !== "teacher" ? <span className="text-[10px] text-text-muted italic font-sans">{teacher.roleName}</span> : undefined}
                                            onRemove={readOnly || !canRemoveTeacher(teacher) ? undefined : () => removeTeacher(teacher.id)}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="py-4 flex flex-col items-center justify-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed">
                                    <p className="text-sm text-text-muted italic font-sans text-center">Sin responsables asignados</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ── Tab Membresía / Alumnos ── */}
            {activeTab === "members" && isAdmin && (
                <div className="flex flex-col gap-8">

                    {/* Configuración AD */}
                    <div className="flex flex-col gap-4 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <Database size={16} className="text-brand-primary" />
                                Grupos Azure AD vinculados ({draft.adGroups.length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Los usuarios de estos grupos de directorio se incorporan automáticamente al hacer login.
                            </span>
                        </div>
                        {!readOnly && (
                            <AsyncSelect
                                placeholder="Buscar grupo AD en el sistema..."
                                loadOptions={loadAdGroups}
                                value=""
                                onChange={handleAdGroupSelect}
                            />
                        )}
                        {draft.adGroups.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                {draft.adGroups.map((adGroup) => (
                                    <SelectedItem
                                        key={adGroup.id}
                                        title={adGroup.name}
                                        onRemove={readOnly ? undefined : () => removeAdGroup(adGroup.id)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-4 text-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed">Sin sincronización activa</p>
                        )}
                    </div>

                    {/* Miembros incorporados por Azure AD (read-only) */}
                    <div className="flex flex-col gap-4 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <Users size={16} className="text-brand-primary" />
                                Miembros vía Azure AD ({(draft.adMembers ?? []).length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Usuarios que se han incorporado a través de un grupo de directorio vinculado. Solo lectura.
                            </span>
                        </div>
                        {(draft.adMembers ?? []).length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 max-h-72 overflow-y-auto pr-1">
                                {(draft.adMembers ?? []).map((member) => (
                                    <div key={member.id} className="flex items-center gap-2">
                                        <div className="flex-1 min-w-0">
                                            <SelectedItem title={member.name} subtitle={member.email} />
                                        </div>
                                        {onViewMember && (
                                            <button type="button" onClick={() => onViewMember(member.id)}
                                                className="p-3 text-text-muted hover:text-brand-primary transition-colors shrink-0 rounded-xl outline-1 -outline-offset-1 outline-border-line bg-bg-card hover:bg-brand-surface"
                                                title="Ver ficha del alumno">
                                                <Eye size={16} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-6 flex flex-col items-center justify-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed mt-2">
                                <p className="text-sm text-text-muted italic font-sans text-center">Ningún usuario se ha incorporado vía Azure AD todavía.</p>
                            </div>
                        )}
                    </div>

                    {/* Miembros asignados directamente (editables) */}
                    <div className="flex flex-col gap-4 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <Users size={16} className="text-brand-primary" />
                                Asignados directamente ({draft.members.length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Usuarios añadidos manualmente a este grupo, con independencia de Azure AD.
                            </span>
                        </div>
                        {!readOnly && (
                            <div className="z-10 relative">
                                <AsyncSelect placeholder="Buscar usuario por nombre..." loadOptions={loadUsers} value="" onChange={handleUserSelect} />
                            </div>
                        )}
                        {draft.members.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 max-h-72 overflow-y-auto pr-1">
                                {draft.members.map((member) => (
                                    <div key={member.id} className="flex items-center gap-2">
                                        <div className="flex-1 min-w-0">
                                            <SelectedItem title={member.name} subtitle={member.email} onRemove={readOnly ? undefined : () => removeMember(member.id)} />
                                        </div>
                                        {onViewMember && (
                                            <button type="button" onClick={() => onViewMember(member.id)}
                                                className="p-3 text-text-muted hover:text-brand-primary transition-colors shrink-0 rounded-xl outline-1 -outline-offset-1 outline-border-line bg-bg-card hover:bg-brand-surface"
                                                title="Ver ficha del alumno">
                                                <Eye size={16} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-6 flex flex-col items-center justify-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed mt-2">
                                <p className="text-sm text-text-muted italic font-sans text-center">Sin miembros asignados directamente.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "members" && isSop && (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-4 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                                <Users size={16} className="text-brand-primary" />
                                Alumnos del grupo ({(draft.adMembers ?? []).length + draft.members.length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Lista completa de alumnos. Puedes añadir manualmente alumnos que requieran seguimiento en este grupo.
                            </span>
                        </div>
                        {!readOnly && (
                            <div className="z-10 relative">
                                <AsyncSelect placeholder="Buscar alumno por nombre..." loadOptions={loadUsers} value="" onChange={handleUserSelect} />
                            </div>
                        )}
                        {(() => {
                            const all = [...(draft.adMembers ?? []), ...draft.members];
                            return all.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 max-h-96 overflow-y-auto pr-1">
                                    {all.map((member) => (
                                        <div key={member.id} className="flex items-center gap-2">
                                            <div className="flex-1 min-w-0">
                                                <SelectedItem
                                                    title={member.name}
                                                    subtitle={member.email}
                                                    onRemove={readOnly || draft.members.every(m => m.id !== member.id) ? undefined : () => removeMember(member.id)}
                                                />
                                            </div>
                                            {onViewMember && (
                                                <button type="button" onClick={() => onViewMember(member.id)}
                                                    className="p-3 text-text-muted hover:text-brand-primary transition-colors shrink-0 rounded-xl outline-1 -outline-offset-1 outline-border-line bg-bg-card hover:bg-brand-surface"
                                                    title="Ver ficha del alumno">
                                                    <Eye size={16} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-6 flex flex-col items-center justify-center bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line border-dashed mt-2">
                                    <p className="text-sm text-text-muted italic font-sans text-center">Sin alumnos en este grupo.</p>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* ── Tab Colecciones ── */}
            {activeTab === "collections" && (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-1 p-5 bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <span className="text-sm font-bold text-text-main font-sans flex items-center gap-2">
                            <BookOpen size={16} className="text-brand-primary" /> Asignar colecciones de juegos
                        </span>
                        <span className="text-xs text-text-muted font-sans mb-3">
                            Todos los alumnos de esta clase tendrán que completar las colecciones asignadas.
                        </span>

                        {!readOnly && (
                            <CollectionSearch onPick={addCollection} excludeIds={collections.map((c) => c.id)} />
                        )}
                    </div>

                    {colLoading ? (
                        <div className="flex items-center justify-center py-12 gap-3 text-text-muted">
                            <Loader2 size={20} className="animate-spin text-brand-primary" />
                            <span className="text-sm font-medium font-sans">Cargando colecciones...</span>
                        </div>
                    ) : !collectionsLoaded ? (
                        <div className="py-12" />
                    ) : collections.length === 0 ? (
                        <div className="py-16 flex flex-col items-center gap-3 text-text-muted bg-bg-app/30 rounded-2xl outline-1 -outline-offset-1 outline-border-line border-dashed">
                            <BookOpen size={32} className="opacity-40" />
                            <p className="text-sm italic font-sans">No hay colecciones asignadas al grupo.</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {collections.map((c) => (
                                <CollectionItem
                                    key={c.id}
                                    name={c.name}
                                    dueDate={c.dueDate}
                                    showIcon={false}
                                    onRemove={!readOnly ? () => removeCollection(c.id) : undefined}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </SlideOver>
    );
};
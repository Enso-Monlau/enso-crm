import React, { useState, useEffect, useRef } from "react";
import { SlideOver } from "../ui/SlideOver";
import { Tabs } from "../shared/Tabs";
import { TextInput } from "../ui/TextInput";
import { SelectInput } from "../shared/SelectInput";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";
import { Search, BookOpen, X, CalendarClock, Loader2, Eye, Trash2, Users, Shield, Info } from "lucide-react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type GroupTab = "general" | "members" | "collections";

export interface GroupSlideOverData {
    id: string;
    name: string;
    tutorIds: string[];
    tutors: { id: string; name: string; roleName?: string }[];
    members: { id: string; name: string; email: string }[];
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
interface TutorOption { value: string; label: string; }

interface GroupSlideOverProps {
    isOpen: boolean;
    onClose: () => void;
    group: GroupSlideOverData;
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
    loadUsers: (query: string) => Promise<AsyncOption[]>;
    loadAdGroups: (query: string) => Promise<AsyncOption[]>;
    onSave?: (data: GroupSlideOverData) => void;
    onViewMember?: (userId: string) => void;
    readOnly?: boolean;
    onDelete?: (id: string) => void;
    canRemoveAllTutors?: boolean;
    canManageCollections?: boolean;
    currentUserRole?: 'admin' | 'sop'; // NUEVO: Para adaptar la UX
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function numericGroupId(id: string): string {
    return id.startsWith("enso-") ? id.slice(5) : id;
}

// ─── Buscador de colecciones ──────────────────────────────────────────────────

function CollectionSearch({ onPick, excludeIds = [] }: { onPick: (c: CollectionSummary) => void; excludeIds?: string[]; }) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<CollectionSummary[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const hasTyped = useRef(false);
    const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const wrapRef = useRef<HTMLDivElement>(null);

    const fetchResults = async (q: string) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/collections/search?q=${encodeURIComponent(q)}`);
            const data: { value: string; label: string; meta?: { dueDate?: string } }[] = await res.json();
            setResults(data.map((d) => ({ id: d.value, name: d.label, dueDate: d.meta?.dueDate ?? null, gamesCount: 0 })));
            setOpen(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!hasTyped.current) return;
        clearTimeout(timeout.current);
        if (!query.trim()) { setResults([]); setOpen(false); return; }
        timeout.current = setTimeout(() => fetchResults(query), 300);
        return () => clearTimeout(timeout.current);
    }, [query]);

    useEffect(() => {
        const handler = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const available = results.filter((r) => !excludeIds.includes(r.id));

    return (
        <div ref={wrapRef} className="relative">
            <div className="flex items-center gap-2 bg-bg-app outline-1 -outline-offset-1 outline-border-line rounded-xl px-4 h-11 focus-within:outline-brand-primary focus-within:bg-bg-card transition-all">
                {loading ? <Loader2 size={16} className="text-brand-primary animate-spin shrink-0" /> : <Search size={16} className="text-text-muted shrink-0" />}
                <input
                    type="text"
                    value={query}
                    onChange={(e) => { hasTyped.current = true; setQuery(e.target.value); }}
                    onFocus={() => { if (results.length > 0) { setOpen(true); return; } fetchResults(""); }}
                    placeholder="Buscar colección para asignar..."
                    className="flex-1 text-sm outline-none bg-transparent text-text-main placeholder:text-text-muted font-sans"
                />
            </div>
            {open && !loading && available.length > 0 && (
                <div className="absolute z-50 top-full mt-2 w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-xl shadow-lg overflow-hidden flex flex-col p-1">
                    {available.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => { onPick(c); setQuery(""); setResults([]); setOpen(false); hasTyped.current = false; }}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-text-main hover:bg-bg-app flex items-center gap-2.5 transition-colors font-sans"
                        >
                            <BookOpen size={16} className="text-text-muted shrink-0" />
                            <span className="flex-1 truncate font-medium">{c.name}</span>
                        </button>
                    ))}
                </div>
            )}
            {open && !loading && query.trim() && available.length === 0 && (
                <div className="absolute z-50 top-full mt-2 w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-xl shadow-sm px-4 py-3 text-sm text-text-muted font-sans text-center">
                    Sin resultados
                </div>
            )}
        </div>
    );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export const GroupSlideOver: React.FC<GroupSlideOverProps> = ({
    isOpen,
    onClose,
    group,
    availableRoles,
    availableTutors,
    loadUsers,
    loadAdGroups,
    onSave,
    onViewMember,
    readOnly = false,
    canRemoveAllTutors = true,
    onDelete,
    canManageCollections = true,
    currentUserRole = 'admin', // Por defecto admin para no romper funcionalidad existente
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
    }, [group.id, isOpen]);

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

    const canRemoveTutor = (t: { roleName?: string }) => {
        if (canRemoveAllTutors) return true;
        return (t.roleName?.toLowerCase() ?? "") === "teacher";
    };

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

    const removeTutor = (id: string) =>
        setDraft((prev) => ({
            ...prev,
            tutorIds: prev.tutorIds.filter((t) => t !== id),
            tutors: prev.tutors.filter((t) => t.id !== id),
        }));

    const unselectedTutors = availableTutors.filter((t) => !draft.tutorIds.includes(t.value));
    const handleSearchTutors = async (query: string): Promise<AsyncOption[]> => {
        if (!query) return unselectedTutors;
        return unselectedTutors.filter((t) => t.label.toLowerCase().includes(query.toLowerCase()));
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

    // TABS ADAPTADOS
    const tabs = [
        { label: "General", value: "general" },
        { label: isSop ? "Alumnos" : "Membresía", value: "members" },
        ...(isStudentGroup && canManageCollections ? [{ label: "Colecciones", value: "collections" }] : []),
    ];

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo grupo"}
            description={isAdmin ? "Gestión técnica de grupos de ensō" : "Gestión y seguimiento de clase"}
            width="lg"
            headerTabs={<Tabs options={tabs} value={activeTab} onChange={(v) => setActiveTab(v as GroupTab)} />}
            footer={
                readOnly ? (
                    <Button variant="ghost" onClick={onClose}>Cerrar</Button>
                ) : (
                    <div className="flex justify-between w-full">
                        {isAdmin && onDelete ? (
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
            {/* ── General ── */}
            {activeTab === "general" && (
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col gap-4">
                        <TextInput
                            label="Nombre del grupo"
                            value={draft.name}
                            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                            disabled={readOnly || isSop} // El SOP no suele renombrar las clases oficiales
                        />
                        
                        <SelectInput
                            label="Rol técnico del grupo"
                            placeholder="Selecciona un rol..."
                            options={availableRoles}
                            value={draft.roleId}
                            onChange={(e) => {
                                const selectedRole = availableRoles.find((r) => r.value === e.target.value);
                                setDraft({ ...draft, roleId: e.target.value, roleName: selectedRole?.label ?? "" });
                            }}
                            disabled={readOnly}
                        />
                    </div>

                    <div className="flex flex-col gap-4 bg-bg-app/50 p-5 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans">
                                Docentes responsables ({draft.tutors.length})
                            </span>
                            <span className="text-xs text-text-muted font-sans">
                                Profesores o tutores que gestionan este grupo.
                            </span>
                        </div>

                        {!readOnly && unselectedTutors.length > 0 && (
                            <div className="z-10 relative">
                                <AsyncSelect
                                    placeholder="Buscar docente..."
                                    loadOptions={handleSearchTutors}
                                    value=""
                                    onChange={(value) => { if (value) addTutor(value); }}
                                />
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            {draft.tutors.length > 0 ? (
                                draft.tutors.map((tutor) => (
                                    <SelectedItem
                                        key={tutor.id}
                                        title={tutor.name}
                                        badge={
                                            tutor.roleName && tutor.roleName !== "teacher" 
                                                ? <span className="text-xs text-text-muted italic font-sans">{tutor.roleName}</span> 
                                                : undefined
                                        }
                                        onRemove={readOnly || !canRemoveTutor(tutor) ? undefined : () => removeTutor(tutor.id)}
                                    />
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2 text-center">
                                    Sin responsables asignados
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Membresía / Alumnos ── */}
            {activeTab === "members" && (
                <div className="flex flex-col gap-8">
                    
                    {/* Explicación adaptada al Rol */}
                    <div className="flex items-start gap-3 px-5 py-4 bg-state-info-subtle rounded-xl outline-1 -outline-offset-1 outline-state-info/30">
                        <Info size={20} className="text-state-info shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-1">
                            <p className="text-sm font-bold text-state-info font-sans">Sincronización automática</p>
                            <p className="text-sm text-state-info/80 font-sans leading-relaxed">
                                {isAdmin 
                                    ? "Los grupos AD vinculados heredan su membresía de Azure. Los usuarios de estos grupos quedarán asociados automáticamente a este grupo ensō al iniciar sesión."
                                    : "Este grupo obtiene a los alumnos automáticamente de la base de datos del centro. Si falta algún alumno, aparecerá en cuanto inicie sesión."
                                }
                            </p>
                        </div>
                    </div>

                    {/* Gestión AD (Admin = Editable, SOP = Readonly minimalista) */}
                    <div className="flex flex-col gap-4">
                        {isAdmin ? (
                            <>
                                <div className="flex flex-col gap-1">
                                    <span className="text-sm font-bold text-text-main font-sans">
                                        Grupos de Azure AD ({draft.adGroups.length})
                                    </span>
                                </div>
                                {!readOnly && (
                                    <AsyncSelect
                                        placeholder="Buscar grupo AD por nombre..."
                                        loadOptions={loadAdGroups}
                                        value=""
                                        onChange={handleAdGroupSelect}
                                    />
                                )}
                                {draft.adGroups.length > 0 ? (
                                    <div className="flex flex-col gap-2">
                                        {draft.adGroups.map((adGroup) => (
                                            <SelectedItem
                                                key={adGroup.id}
                                                title={adGroup.name}
                                                badge={<Badge label="Azure AD" variant="blue" withDot={false} />}
                                                onRemove={readOnly ? undefined : () => removeAdGroup(adGroup.id)}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-text-muted italic font-sans py-2 text-center bg-bg-app rounded-xl">Sin grupos AD vinculados</p>
                                )}
                            </>
                        ) : (
                            draft.adGroups.length > 0 && (
                                <div className="flex flex-col gap-2">
                                    <span className="text-sm font-bold text-text-main font-sans">Clases oficiales vinculadas</span>
                                    <div className="flex flex-wrap gap-2">
                                        {draft.adGroups.map((adGroup) => (
                                            <Badge key={adGroup.id} label={adGroup.name} variant="blue" />
                                        ))}
                                    </div>
                                </div>
                            )
                        )}
                    </div>

                    <div className="h-px w-full bg-border-line" />

                    {/* Miembros Directos */}
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-text-main font-sans">
                                {isSop ? "Alumnos añadidos manualmente" : "Miembros directos"} ({draft.members.length})
                            </span>
                            {isSop && <span className="text-xs text-text-muted font-sans">Casos excepcionales que no están en la lista oficial.</span>}
                        </div>

                        {!readOnly && (
                            <AsyncSelect
                                placeholder="Buscar usuario por nombre o email..."
                                loadOptions={loadUsers}
                                value=""
                                onChange={handleUserSelect}
                            />
                        )}
                        
                        {draft.members.length > 0 ? (
                            <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
                                {draft.members.map((member) => (
                                    <div key={member.id} className="flex items-center gap-2">
                                        <div className="flex-1 min-w-0">
                                            <SelectedItem
                                                title={member.name}
                                                subtitle={member.email}
                                                onRemove={readOnly ? undefined : () => removeMember(member.id)}
                                            />
                                        </div>
                                        {onViewMember && (
                                            <button
                                                type="button"
                                                onClick={() => onViewMember(member.id)}
                                                className="p-3 text-text-muted hover:text-brand-primary transition-colors shrink-0 rounded-xl outline-1 -outline-offset-1 outline-border-line bg-bg-card hover:bg-brand-surface hover:outline-brand-primary/30"
                                                title="Ver perfil del alumno"
                                            >
                                                <Eye size={18} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-4 text-center bg-bg-app/50 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                Sin miembros asignados manualmente
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* ── Colecciones ── */}
            {activeTab === "collections" && (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-1">
                        <span className="text-sm font-bold text-text-main font-sans">Asignar colecciones</span>
                        <span className="text-xs text-text-muted font-sans">Todos los alumnos del grupo recibirán estos juegos.</span>
                    </div>

                    {!readOnly && (
                        <CollectionSearch onPick={addCollection} excludeIds={collections.map((c) => c.id)} />
                    )}

                    {colLoading ? (
                        <div className="flex items-center justify-center py-12 gap-3 text-text-muted">
                            <Loader2 size={20} className="animate-spin text-brand-primary" />
                            <span className="text-sm font-medium font-sans">Cargando progreso...</span>
                        </div>
                    ) : !collectionsLoaded ? (
                        <div className="py-12" />
                    ) : collections.length === 0 ? (
                        <div className="py-12 flex flex-col items-center gap-3 text-text-muted bg-bg-app/50 rounded-2xl outline-1 -outline-offset-1 outline-border-line">
                            <BookOpen size={32} className="opacity-40" />
                            <p className="text-sm italic font-sans">No hay colecciones asignadas a este grupo.</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {collections.map((c) => (
                                <div key={c.id} className="flex items-center justify-between px-5 py-4 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line shadow-sm gap-4 transition-all hover:bg-bg-app/50">
                                    <div className="flex flex-col min-w-0 flex-1 gap-1">
                                        <span className="text-sm font-bold text-text-main truncate font-sans">{c.name}</span>
                                        {c.dueDate && (
                                            <span className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                                                <CalendarClock size={14} />
                                                Límite: {new Date(c.dueDate).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                            </span>
                                        )}
                                    </div>
                                    {!readOnly && (
                                        <button
                                            type="button"
                                            onClick={() => removeCollection(c.id)}
                                            className="text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors shrink-0 p-2 rounded-lg"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </SlideOver>
    );
};
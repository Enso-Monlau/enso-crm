import React, { useState, useEffect, useRef } from "react";
import { SlideOver } from "../ui/SlideOver";
import { Tabs } from "../shared/Tabs";
import { TextInput } from "../ui/TextInput";
import { SelectInput } from "../shared/SelectInput";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { AsyncSelect, AsyncOption } from "../shared/AsyncSelect";
import { SelectedItem } from "../shared/SelectedItem";
import { Search, BookOpen, X, CalendarClock } from "lucide-react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

type GroupTab = "general" | "members" | "collections";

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

interface CollectionSummary {
    id: string;
    name: string;
    dueDate: string | null;
    gamesCount: number;
}

interface RoleOption  { value: string; label: string }
interface TutorOption { value: string; label: string }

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function xsrfToken(): string {
    return decodeURIComponent(
        document.cookie.split('; ').find(r => r.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=') ?? ''
    );
}

function numericGroupId(id: string): string {
    return id.startsWith('enso-') ? id.slice(5) : id;
}

// ─── Buscador de colecciones (inline) ─────────────────────────────────────────

function CollectionSearch({ onPick }: { onPick: (c: CollectionSummary) => void }) {
    const [query, setQuery]     = useState('');
    const [results, setResults] = useState<CollectionSummary[]>([]);
    const [open, setOpen]       = useState(false);
    const timeout               = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const wrapRef               = useRef<HTMLDivElement>(null);

    const fetchResults = async (q: string) => {
        const res  = await fetch(`/api/collections/search?q=${encodeURIComponent(q)}`);
        const data: { value: string; label: string; meta?: { dueDate?: string } }[] = await res.json();
        setResults(data.map(d => ({ id: d.value, name: d.label, dueDate: d.meta?.dueDate ?? null, gamesCount: 0 })));
        setOpen(true);
    };

    useEffect(() => {
        clearTimeout(timeout.current);
        timeout.current = setTimeout(() => fetchResults(query), 300);
        return () => clearTimeout(timeout.current);
    }, [query]);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div ref={wrapRef} className="relative">
            <div className="flex items-center gap-2 bg-bg-card border border-border-line rounded-lg px-3 h-9 focus-within:ring-2 focus-within:ring-brand-primary/30">
                <Search size={13} className="text-text-muted shrink-0" />
                <input
                    type="text"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    onFocus={() => { if (results.length === 0) fetchResults(''); else setOpen(true); }}
                    placeholder="Buscar colección..."
                    className="flex-1 text-sm outline-none bg-transparent text-text-main placeholder:text-text-muted"
                />
            </div>
            {open && results.length > 0 && (
                <div className="absolute z-50 top-full mt-1 w-full bg-bg-card border border-border-line rounded-lg shadow-lg overflow-hidden">
                    {results.map(c => (
                        <button key={c.id} type="button" onClick={() => { onPick(c); setQuery(''); setOpen(false); }}
                            className="w-full text-left px-3 py-2.5 text-sm text-text-main hover:bg-bg-app flex items-center gap-2 transition-colors">
                            <BookOpen size={13} className="text-text-muted shrink-0" />
                            <span className="flex-1 truncate">{c.name}</span>
                        </button>
                    ))}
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
    readOnly = false,
}) => {
    const [activeTab, setActiveTab]         = useState<GroupTab>("general");
    const [draft, setDraft]                 = useState<GroupSlideOverData>(group);
    const [collections, setCollections]     = useState<CollectionSummary[]>([]);
    const [collectionsLoaded, setColLoaded] = useState(false);
    const [colSaving, setColSaving]         = useState(false);

    const isStudentGroup = draft.roleName === 'student';
    const nid            = numericGroupId(draft.id);

    useEffect(() => {
        setDraft(group);
        setActiveTab("general");
        setCollections([]);
        setColLoaded(false);
    }, [group.id, isOpen]);

    // Cargar colecciones al abrir esa pestaña
    useEffect(() => {
        if (activeTab !== 'collections' || collectionsLoaded || !nid) return;
        fetch(`/api/groups/${nid}/collections`)
            .then(r => r.json())
            .then((data: CollectionSummary[]) => { setCollections(data); setColLoaded(true); });
    }, [activeTab, collectionsLoaded, nid]);

    // ── Actualizar colecciones inmediatamente ─────────────────────────────────

    const syncCollections = async (newList: CollectionSummary[]) => {
        setColSaving(true);
        await fetch(`/api/groups/${nid}/collections`, {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
            body:    JSON.stringify({ collectionIds: newList.map(c => c.id) }),
        });
        setColSaving(false);
    };

    const addCollection = (c: CollectionSummary) => {
        if (collections.some(x => x.id === c.id)) return;
        const next = [...collections, c];
        setCollections(next);
        syncCollections(next);
    };

    const removeCollection = (id: string) => {
        const next = collections.filter(c => c.id !== id);
        setCollections(next);
        syncCollections(next);
    };

    // ── Tutores ───────────────────────────────────────────────────────────────

    const addTutor = (value: string) => {
        if (!value || draft.tutorIds.includes(value)) return;
        const option = availableTutors.find(t => t.value === value);
        if (!option) return;
        setDraft(prev => ({ ...prev, tutorIds: [...prev.tutorIds, value], tutors: [...prev.tutors, { id: value, name: option.label }] }));
    };

    const removeTutor = (id: string) => {
        setDraft(prev => ({ ...prev, tutorIds: prev.tutorIds.filter(t => t !== id), tutors: prev.tutors.filter(t => t.id !== id) }));
    };

    const unselectedTutors = availableTutors.filter(t => !draft.tutorIds.includes(t.value));

    const handleSearchTutors = async (query: string): Promise<AsyncOption[]> => {
        if (!query) return unselectedTutors;
        return unselectedTutors.filter(t => t.label.toLowerCase().includes(query.toLowerCase()));
    };

    // ── Miembros ──────────────────────────────────────────────────────────────

    const removeMember = (userId: string) =>
        setDraft(prev => ({ ...prev, members: prev.members.filter(m => m.id !== userId) }));

    const handleUserSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.members.some(m => m.id === value)) return;
        setDraft(prev => ({ ...prev, members: [...prev.members, { id: value, name: option.label, email: (option.meta?.email as string) ?? '' }] }));
    };

    // ── Grupos AD ─────────────────────────────────────────────────────────────

    const handleAdGroupSelect = (value: string, option?: AsyncOption) => {
        if (!value || !option || draft.adGroupIds.includes(value)) return;
        setDraft(prev => ({ ...prev, adGroupIds: [...prev.adGroupIds, value], adGroups: [...prev.adGroups, { id: value, name: option.label }] }));
    };

    const removeAdGroup = (id: string) =>
        setDraft(prev => ({ ...prev, adGroupIds: prev.adGroupIds.filter(g => g !== id), adGroups: prev.adGroups.filter(g => g.id !== id) }));

    // ── Guardar ───────────────────────────────────────────────────────────────

    const handleSave = () => { onSave?.(draft); onClose(); };

    // ── Tabs ──────────────────────────────────────────────────────────────────

    const tabs = [
        { label: "General",    value: "general"     },
        { label: "Membresía",  value: "members"     },
        ...(isStudentGroup ? [{ label: "Colecciones", value: "collections" }] : []),
    ];

    return (
        <SlideOver
            isOpen={isOpen}
            onClose={onClose}
            title={draft.name || "Nuevo grupo"}
            description="Gestión del grupo de ensō"
            width="lg"
            headerTabs={
                <Tabs options={tabs} value={activeTab} onChange={v => setActiveTab(v as GroupTab)} />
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
                    <TextInput label="Nombre del grupo" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} disabled={readOnly} />

                    <SelectInput label="Rol del grupo" placeholder="Selecciona un rol..." options={availableRoles}
                        value={draft.roleId} onChange={e => setDraft({ ...draft, roleId: e.target.value })} disabled={readOnly} />

                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                            Tutores responsables ({draft.tutors.length})
                        </span>
                        {!readOnly && unselectedTutors.length > 0 && (
                            <div className="mb-2 z-10 relative">
                                <AsyncSelect placeholder="Buscar y añadir responsable..." loadOptions={handleSearchTutors}
                                    value="" onChange={value => { if (value) addTutor(value); }} />
                            </div>
                        )}
                        <div className="flex flex-col gap-1.5">
                            {draft.tutors.length > 0 ? (
                                draft.tutors.map(tutor => (
                                    <SelectedItem key={tutor.id} title={tutor.name} onRemove={readOnly ? undefined : () => removeTutor(tutor.id)} />
                                ))
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2">Sin responsables asignados</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Tab Membresía ── */}
            {activeTab === "members" && (
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col gap-4">
                        <div className="px-4 py-3 bg-state-info-subtle rounded-lg outline-1 -outline-offset-1 outline-border-line text-sm text-text-main font-sans">
                            Los grupos AD vinculados heredan su membresía de Azure. Los usuarios de estos grupos quedarán asociados automáticamente a este grupo ensō al iniciar sesión.
                        </div>
                        <div className="flex flex-col gap-2">
                            {!readOnly && (
                                <AsyncSelect label={`Grupos AD vinculados (${draft.adGroups.length})`}
                                    placeholder="Buscar grupo AD por nombre..." loadOptions={loadAdGroups} value="" onChange={handleAdGroupSelect} />
                            )}
                            {readOnly && (
                                <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                    Grupos AD vinculados ({draft.adGroups.length})
                                </span>
                            )}
                            {draft.adGroups.length > 0 ? (
                                <div className="flex flex-col gap-1.5 mt-1">
                                    {draft.adGroups.map(adGroup => (
                                        <SelectedItem key={adGroup.id} title={adGroup.name}
                                            badge={<Badge label="Azure AD" variant="gray" withDot={false} />}
                                            onRemove={readOnly ? undefined : () => removeAdGroup(adGroup.id)} />
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-text-muted italic font-sans py-2">Sin grupos AD vinculados</p>
                            )}
                        </div>
                    </div>

                    <div className="h-px w-full bg-border-line" />

                    <div className="flex flex-col gap-2">
                        {!readOnly && (
                            <AsyncSelect label={`Miembros directos (${draft.members.length})`}
                                placeholder="Buscar usuario por nombre o email..." loadOptions={loadUsers} value="" onChange={handleUserSelect} />
                        )}
                        {readOnly && (
                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                Miembros directos ({draft.members.length})
                            </span>
                        )}
                        {draft.members.length > 0 ? (
                            <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto mt-1">
                                {draft.members.map(member => (
                                    <SelectedItem key={member.id} title={member.name} subtitle={member.email}
                                        onRemove={readOnly ? undefined : () => removeMember(member.id)} />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-text-muted italic font-sans py-2">Sin miembros directos asignados</p>
                        )}
                    </div>
                </div>
            )}

            {/* ── Tab Colecciones (solo grupos de alumnos) ── */}
            {activeTab === "collections" && (
                <div className="flex flex-col gap-4">
                    {!readOnly && (
                        <CollectionSearch onPick={addCollection} />
                    )}

                    {colSaving && (
                        <p className="text-xs text-text-muted text-center animate-pulse">Guardando...</p>
                    )}

                    {!collectionsLoaded ? (
                        <p className="text-sm text-text-muted italic py-4 text-center">Cargando...</p>
                    ) : collections.length === 0 ? (
                        <div className="py-12 flex flex-col items-center gap-2 text-text-muted">
                            <BookOpen size={28} className="opacity-40" />
                            <p className="text-sm italic">Sin colecciones asignadas</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {collections.map(c => (
                                <div key={c.id} className="flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg border border-border-line gap-3">
                                    <div className="flex flex-col min-w-0 flex-1">
                                        <span className="text-sm font-semibold text-text-main truncate">{c.name}</span>
                                        {c.dueDate && (
                                            <span className="flex items-center gap-1 text-xs text-text-muted mt-0.5">
                                                <CalendarClock size={11} />
                                                {new Date(c.dueDate).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        )}
                                    </div>
                                    {!readOnly && (
                                        <button type="button" onClick={() => removeCollection(c.id)}
                                            className="text-text-muted hover:text-state-error transition-colors shrink-0 p-1 rounded">
                                            <X size={15} />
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

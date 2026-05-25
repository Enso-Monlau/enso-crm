import { useState, useRef, useEffect } from "react";
import { router } from "@inertiajs/react";
import {
    ArrowLeft,
    Sun,
    Cloud,
    User,
    BookOpen,
    AlertTriangle,
    Search,
    Loader2,
    X,
    CalendarClock,
    Smile,
    Meh,
    Frown,
    GraduationCap,
    ArrowRight,
} from "lucide-react";
import MainLayout from "@/Layouts/MainLayout";
import { Head } from "@inertiajs/react";
import { PageHeader } from "@/Components/shared/PageHeader";
import { Tabs } from "@/Components/shared/Tabs";
import { Button } from "@/Components/ui/Button";
import { Badge } from "@/Components/ui/Badge";
import { Card } from "@/Components/ui/Card";
import { IconWrapper } from "@/Components/ui/IconWrapper";
import { toast } from "@/lib/toast";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface GroupReportGroup {
    id: string;
    name: string;
    roleName?: string | null;
    teachers: { id: string; name: string }[];
    studentsCount: number;
    climate?: "sunny" | "cloudy" | null;
    risk?: { low: number; medium: number; high: number };
}

export interface GroupReportMember {
    id: string;
    name: string;
    email: string;
    risk?: "low" | "medium" | "high" | null;
    mood?: "great" | "good" | "regular" | "bad" | null;
    totalGames: number;
    completedGames: number;
    completionPct: number;
    isMine?: boolean;
}

export interface GroupReportCollection {
    id: string;
    name: string;
    dueDate: string | null;
    gamesCount: number;
}

export interface GroupReportTemplateProps {
    group: GroupReportGroup;
    members: GroupReportMember[];
    collections: GroupReportCollection[];
    canManageCollections: boolean;
    studentReportBase: string;
    backUrl: string;
    groupNumericId: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const riskVariant = (risk?: string | null) => {
    switch (risk) {
        case "high":   return "red"    as const;
        case "medium": return "yellow" as const;
        case "low":    return "green"  as const;
        default:       return "gray"   as const;
    }
};

const riskLabel = (risk?: string | null) => {
    switch (risk) {
        case "high":   return "Alto";
        case "medium": return "Medio";
        case "low":    return "Bajo";
        default:       return "—";
    }
};

const moodIcon = (mood?: string | null) => {
    switch (mood) {
        case "great":   return <IconWrapper icon={<Smile size={15} />} variant="transparent" theme="success" />;
        case "good":    return <IconWrapper icon={<Smile size={15} />} variant="transparent" theme="info"    />;
        case "regular": return <IconWrapper icon={<Meh   size={15} />} variant="transparent" theme="warning" />;
        case "bad":     return <IconWrapper icon={<Frown size={15} />} variant="transparent" theme="error"   />;
        default:        return <span className="text-text-muted text-sm">—</span>;
    }
};

function xsrfToken(): string {
    return decodeURIComponent(
        document.cookie
            .split("; ")
            .find((r) => r.startsWith("XSRF-TOKEN="))
            ?.split("=").slice(1).join("=") ?? "",
    );
}

// ─── CollectionSearch ─────────────────────────────────────────────────────────

interface CollectionSummary {
    id: string;
    name: string;
    dueDate: string | null;
    gamesCount: number;
}

function CollectionSearch({ onPick, excludeIds = [] }: { onPick: (c: CollectionSummary) => void; excludeIds?: string[] }) {
    const [query, setQuery]     = useState("");
    const [results, setResults] = useState<CollectionSummary[]>([]);
    const [open, setOpen]       = useState(false);
    const [loading, setLoading] = useState(false);
    const hasTyped              = useRef(false);
    const timeout               = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const wrapRef               = useRef<HTMLDivElement>(null);

    const fetchResults = async (q: string) => {
        setLoading(true);
        try {
            const res  = await fetch(`/api/collections/search?q=${encodeURIComponent(q)}`);
            const data: { value: string; label: string; meta?: { dueDate?: string } }[] = await res.json();
            setResults(data.map(d => ({ id: d.value, name: d.label, dueDate: d.meta?.dueDate ?? null, gamesCount: 0 })));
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
        const h = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    const available = results.filter(r => !excludeIds.includes(r.id));

    return (
        <div ref={wrapRef} className="relative">
            <div className="flex items-center gap-2 bg-bg-app outline-1 -outline-offset-1 outline-border-line rounded-xl px-4 h-11 focus-within:outline-brand-primary focus-within:bg-bg-card transition-all">
                {loading ? <Loader2 size={16} className="text-brand-primary animate-spin shrink-0" /> : <Search size={16} className="text-text-muted shrink-0" />}
                <input 
                    type="text" 
                    value={query}
                    onChange={e => { hasTyped.current = true; setQuery(e.target.value); }}
                    onFocus={() => { if (results.length > 0) { setOpen(true); return; } fetchResults(""); }}
                    placeholder="Buscar colección..."
                    className="flex-1 text-sm outline-none bg-transparent text-text-main placeholder:text-text-muted font-sans"
                />
            </div>
            {open && !loading && available.length > 0 && (
                <div className="absolute z-50 top-full mt-2 w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-xl shadow-lg overflow-hidden flex flex-col p-1">
                    {available.map(c => (
                        <button key={c.id} type="button"
                            onClick={() => { onPick(c); setQuery(""); setResults([]); setOpen(false); hasTyped.current = false; }}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-text-main hover:bg-bg-app flex items-center gap-2.5 transition-colors font-sans">
                            <BookOpen size={16} className="text-text-muted shrink-0" />
                            <span className="truncate font-medium">{c.name}</span>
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

// ─── Template ─────────────────────────────────────────────────────────────────

export default function GroupReportTemplate({
    group,
    members,
    collections: initialCollections,
    canManageCollections,
    studentReportBase,
    backUrl,
    groupNumericId,
}: GroupReportTemplateProps) {
    type GroupTab = "members" | "collections";

    const [activeTab, setActiveTab]         = useState<GroupTab>("members");
    const [collections, setCollections]     = useState<CollectionSummary[]>(
        initialCollections.map(c => ({ id: c.id, name: c.name, dueDate: c.dueDate, gamesCount: c.gamesCount }))
    );
    const [pendingCols, setPendingCols]     = useState<CollectionSummary[] | null>(null);
    const hasPending                        = pendingCols !== null;
    const currentCols                       = pendingCols ?? collections;

    const addCollection = (c: CollectionSummary) => {
        if (currentCols.some(x => x.id === c.id)) return;
        setPendingCols([...currentCols, c]);
    };
    const removeCollection = (id: string) => setPendingCols(currentCols.filter(c => c.id !== id));

    const saveCollections = () => {
        fetch(`/api/groups/${groupNumericId}/collections`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrfToken() },
            body: JSON.stringify({ collectionIds: currentCols.map(c => c.id) }),
        }).then(() => {
            setCollections(currentCols);
            setPendingCols(null);
            toast.success("Colecciones guardadas correctamente");
        });
    };

    const tabs = [
        { label: "Miembros",    value: "members"     },
        { label: "Colecciones", value: "collections" },
    ];

    return (
        <MainLayout>
            <Head title={`${group.name} · Grupo`} />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col gap-6">
                <PageHeader
                    title={group.name}
                    description={group.roleName === 'student' ? 'Grupo de Alumnos' : (group.roleName ?? "Grupo ensō")}
                    action={
                  
                        <button
                                                        onClick={() => router.get(backUrl)}

                            className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                        >
                            <ArrowLeft size={16} />
                        </button>
                    }
                />

                {/* ── Perfil del grupo ── */}
                <div className="flex flex-wrap items-center gap-4 px-6 py-4 bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line text-sm text-text-muted font-sans shadow-sm">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-brand-surface flex items-center justify-center">
                            <User size={14} className="text-brand-primary" />
                        </div>
                        <span className="font-semibold text-text-main">
                            {group.studentsCount} {group.studentsCount === 1 ? "alumno" : "alumnos"}
                        </span>
                    </div>

                    {group.teachers.length > 0 && (
                        <>
                            <div className="w-px h-6 bg-border-line" />
                            <div className="flex items-center gap-2">
                                <GraduationCap size={16} className="text-text-muted" />
                                <span>{group.teachers.map(t => t.name).join(", ")}</span>
                            </div>
                        </>
                    )}

                    {group.climate != null && (
                        <>
                            <div className="w-px h-6 bg-border-line" />
                            <div className="flex items-center gap-2">
                                {group.climate === "sunny"
                                    ? <><Sun size={16} className="text-state-success" /> <span className="text-text-main font-medium">Clima positivo</span></>
                                    : <><Cloud size={16} className="text-state-warning" /> <span className="text-text-main font-medium">Clima variable</span></>
                                }
                            </div>
                        </>
                    )}

                    {group.risk && (group.risk.low + group.risk.medium + group.risk.high) > 0 && (
                        <>
                            <div className="w-px h-6 bg-border-line" />
                            <div className="flex items-center gap-1.5">
                                <Badge label={String(group.risk.low)}    variant="green"  withDot={false} />
                                <Badge label={String(group.risk.medium)} variant="yellow" withDot={false} />
                                <Badge label={String(group.risk.high)}   variant="red"    withDot={false} />
                            </div>
                        </>
                    )}
                </div>

                <Card noPadding className="overflow-hidden outline-1 -outline-offset-1 outline-border-line rounded-2xl">
                    <div className="px-6 pt-4 border-b border-border-line bg-bg-app/30 w-full">
                        <Tabs options={tabs} value={activeTab} onChange={v => setActiveTab(v as GroupTab)} />
                    </div>

                    {/* ── Tab Miembros ── */}
                    {activeTab === "members" && (
                        <div className="overflow-x-auto w-full">
                            {members.length === 0 ? (
                                <div className="py-20 flex flex-col items-center gap-3 text-text-muted">
                                    <AlertTriangle size={32} className="opacity-40" />
                                    <p className="text-sm italic font-sans">No hay alumnos en este grupo.</p>
                                </div>
                            ) : (
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border-line bg-bg-app/50">
                                            <th className="text-left px-6 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans w-[35%]">Alumno</th>
                                            <th className="text-left px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans w-[13%]">Riesgo</th>
                                            <th className="text-center px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans w-[10%]">Ánimo</th>
                                            <th className="text-left px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans w-[30%]">Progreso</th>
                                            <th className="w-[12%]" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border-line bg-bg-card">
                                        {members.map(m => (
                                            <tr key={m.id} className="hover:bg-bg-app/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-0.5">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-bold text-text-main text-sm font-sans">{m.name}</span>
                                                            {m.isMine && <Badge label="Mi alumno" variant="blue" withDot={false} />}
                                                        </div>
                                                        <span className="text-text-muted text-xs font-sans truncate">{m.email}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <Badge label={riskLabel(m.risk)} variant={riskVariant(m.risk)} withDot={false} />
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    {moodIcon(m.mood)}
                                                </td>
                                                <td className="px-4 py-4">
                                                    {m.totalGames > 0 ? (
                                                        <div className="flex flex-col gap-1.5 max-w-[200px]">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[10px] uppercase font-bold text-text-muted font-sans">{m.completedGames} / {m.totalGames}</span>
                                                                <span className="text-[10px] font-bold text-text-main font-sans">{m.completionPct}%</span>
                                                            </div>
                                                            <div className="h-1.5 w-full rounded-full bg-bg-app overflow-hidden">
                                                                <div className="h-full rounded-full bg-brand-primary transition-all duration-500 ease-out" style={{ width: `${m.completionPct}%` }} />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-text-muted text-xs font-sans">Sin colecciones</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Button
                                                        variant="icon-only"
                                                        icon={<ArrowRight size={18} />}
                                                        aria-label={`Ver informe de ${m.name}`}
                                                        onClick={() => router.get(`${studentReportBase}/${m.id}/report`)}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}

                    {/* ── Tab Colecciones ── */}
                    {activeTab === "collections" && (
                        <div className="p-6 flex flex-col w-full gap-5">
                            {canManageCollections && (
                                <CollectionSearch
                                    onPick={addCollection}
                                    excludeIds={currentCols.map(c => c.id)}
                                />
                            )}

                            {currentCols.length === 0 ? (
                                <div className="py-16 flex flex-col items-center gap-3 text-text-muted bg-bg-app/30 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                    <BookOpen size={32} className="opacity-40" />
                                    <p className="text-sm italic font-sans">No hay colecciones asignadas.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {currentCols.map(c => (
                                        <div key={c.id} className="flex items-center justify-between px-5 py-4 bg-bg-card rounded-xl outline-1 -outline-offset-1 outline-border-line shadow-sm transition-all hover:bg-bg-app/50">
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                <div className="w-10 h-10 rounded-full bg-bg-app flex items-center justify-center shrink-0 text-text-muted">
                                                    <BookOpen size={18} />
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-sm font-bold text-text-main truncate font-sans">{c.name}</span>
                                                    {c.dueDate && (
                                                        <span className="flex items-center gap-1.5 text-xs font-semibold text-text-muted mt-0.5">
                                                            <CalendarClock size={12} />
                                                            Límite: {new Date(c.dueDate).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {canManageCollections && (
                                                <button type="button" onClick={() => removeCollection(c.id)}
                                                    className="text-text-muted hover:text-state-error hover:bg-state-error-subtle transition-colors shrink-0 p-2 rounded-lg">
                                                    <X size={18} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {canManageCollections && hasPending && (
                                <div className="flex justify-end gap-3 pt-4 border-t border-border-line mt-2">
                                    <Button variant="ghost" onClick={() => setPendingCols(null)}>Deshacer cambios</Button>
                                    <Button onClick={saveCollections}>Guardar colecciones</Button>
                                </div>
                            )}
                        </div>
                    )}
                </Card>
            </div>
        </MainLayout>
    );
}
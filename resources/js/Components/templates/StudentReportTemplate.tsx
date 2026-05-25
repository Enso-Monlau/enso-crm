import { useState, useEffect } from "react";
import { router } from "@inertiajs/react";
import {
    Pencil,
    Trash2,
    Plus,
    Download,
    FileText,
    BarChart2,
    X,
    Lock,
    LockOpen,
    User,
    BookOpen,
    GraduationCap,
    Heart,
    Users,
} from "lucide-react";
import axios from 'axios';
import MainLayout from "@/Layouts/MainLayout";
import { Head } from "@inertiajs/react";
import { PageHeader } from "@/Components/shared/PageHeader";
import { Tabs } from "@/Components/shared/Tabs";
import { Button } from "@/Components/ui/Button";
import { Badge } from "@/Components/ui/Badge";
import { Card } from "@/Components/ui/Card";
import { SlideOver } from "@/Components/ui/SlideOver";
import { TextArea } from "@/Components/ui/TextArea";
import { BackButton } from "@/Components/ui/BackButton";
import { EmptyState } from "@/Components/shared/EmptyState";
import { CollectionSearch } from "@/Components/shared/CollectionSearch";
import { CollectionItem } from "@/Components/shared/CollectionItem";
import { EntityCard } from "@/Components/shared/EntityCard";
import { VisibilityToggle } from "@/Components/shared/VisibilityToggle";
import { FileUploader } from "@/Components/shared/FileUploader";
import { Timeline, TimelineEntry } from "@/Components/shared/Timeline";
import { InfoSection, InfoItem } from "@/Components/shared/InfoSection";
import { toast } from "@/lib/toast";
import { GenerateReportModal } from '@/Components/modules/GenerateReportModal';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface TrackingFile { id: string; name: string; type: string; url: string; }
export interface TrackingEntry { id: string; date: string; notes: string; files: TrackingFile[]; authorName: string; isPrivate: boolean; canEdit: boolean; }
export interface InsightEntry { id: string; content: string; date: string; type?: string; outdated?: boolean; }
export interface GameSession { id: string; game: string; collection: string; time: number; errors: number; date: string; is_valid: boolean; }
export interface FamilyRelation { id: string; name: string; email: string; relationshipType: string; }
export interface AcademicTeacher { id: string; name: string; email: string; role: "teacher" | "sop"; group?: string | null; }
export interface StudentGroup { id: string; name: string; year?: string | null; roleName?: string | null; teachers?: string | null; viaAd?: boolean; }

export interface ReportStudent {
    id: string;
    name: string;
    email: string;
    group: string;
    risk?: "low" | "medium" | "high" | null;
    familyRelations?: FamilyRelation[];
}

export interface StudentReportTemplateProps {
    student: ReportStudent;
    trackings: TrackingEntry[];
    insights: InsightEntry[];
    gameSessions: GameSession[];
    academicTeachers?: AcademicTeacher[];
    studentGroups?: StudentGroup[];
    canEdit: boolean;
    canManageTrackings: boolean;
    canManageCollections?: boolean;
    canReferral?: boolean;
    backUrl: string;
    baseUrl: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
    if (!seconds) return "0s";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const riskConfig = (risk?: string | null) => {
    switch (risk) {
        case "high":   return { label: "Alto",  variant: "red" as const };
        case "medium": return { label: "Medio", variant: "yellow" as const };
        case "low":    return { label: "Bajo",  variant: "green" as const };
        default:       return null;
    }
};

function xsrfToken(): string {
    return decodeURIComponent(
        document.cookie.split("; ").find((r) => r.startsWith("XSRF-TOKEN="))?.split("=").slice(1).join("=") ?? "",
    );
}

// ─── Tipos locales ────────────────────────────────────────────────────────────

interface CollectionEntry { id: string; name: string; dueDate: string | null; groupName?: string; }

// ─── Template ─────────────────────────────────────────────────────────────────

interface ReferralForm { type: "chat" | "appointment" | "general"; urgency: "normal" | "high"; reason: string; }
const REFERRAL_EMPTY: ReferralForm = { type: "general", urgency: "normal", reason: "" };

export default function StudentReportTemplate({
    student,
    trackings,
    insights,
    gameSessions,
    academicTeachers = [],
    studentGroups = [],
    canEdit,
    canManageTrackings,
    canManageCollections = false,
    canReferral = false,
    backUrl,
    baseUrl,
}: StudentReportTemplateProps) {
    type ReportTab = "trackings" | "insights" | "sessions" | "family" | "teachers" | "groups" | "collections";

    const [activeTab, setActiveTab] = useState<ReportTab>("trackings");
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    
    // Edición de Trackings
    const [editOpen, setEditOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<TrackingEntry | null>(null);
    const [editNotes, setEditNotes] = useState("");
    const [editIsPrivate, setEditIsPrivate] = useState(true);
    const [editFile, setEditFile] = useState<File | null>(null);
    const [pendingDeleteIds, setPendingDeleteIds] = useState<string[]>([]);
    const [insightLoading, setInsightLoading] = useState(false);
    const [unchanged, setUnchanged] = useState(false);
    const [reportModalOpen, setReportModalOpen] = useState(false);

    // Derivación
    const [referralOpen, setReferralOpen] = useState(false);
    const [referralForm, setReferralForm] = useState<ReferralForm>(REFERRAL_EMPTY);

    const submitReferral = () => {
        router.post("/teacher/referrals",
            { student_id: student.id, type: referralForm.type, urgency: referralForm.urgency, reason: referralForm.reason },
            {
                onSuccess: () => {
                    setReferralOpen(false);
                    setReferralForm(REFERRAL_EMPTY);
                    toast.success("Derivación enviada al equipo de Orientación");
                },
            },
        );
    };

    // Colecciones
    const [groupCols, setGroupCols] = useState<CollectionEntry[]>([]);
    const [individualCols, setIndividual] = useState<CollectionEntry[]>([]);
    const [pendingCols, setPendingCols] = useState<CollectionEntry[] | null>(null);
    const [colsLoaded, setColsLoaded] = useState(false);

    useEffect(() => {
        if (colsLoaded) return;
        fetch(`/api/students/${student.id}/collections`)
            .then((r) => r.json())
            .then((data: { groupCollections: CollectionEntry[]; individualCollections: CollectionEntry[]; }) => {
                setGroupCols(data.groupCollections);
                setIndividual(data.individualCollections);
                setColsLoaded(true);
            });
    }, [colsLoaded, student.id]);

    const currentIndividual = pendingCols ?? individualCols;
    const hasPendingColChanges = pendingCols !== null;

    const addIndividual = (c: CollectionEntry) => {
        if (currentIndividual.some((x) => x.id === c.id) || groupCols.some((g) => g.id === c.id)) return;
        setPendingCols([...currentIndividual, c]);
    };

    const removeIndividual = (id: string) => setPendingCols(currentIndividual.filter((c) => c.id !== id));

    const saveCollections = () => {
        fetch(`/api/students/${student.id}/collections`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrfToken() },
            body: JSON.stringify({ collectionIds: currentIndividual.map((c) => c.id) }),
        }).then(() => {
            setIndividual(currentIndividual);
            setPendingCols(null);
            toast.success("Colecciones actualizadas");
        });
    };

    const tabs = [
        { label: "Seguimientos", value: "trackings" },
        { label: "Insights IA",  value: "insights" },
        { label: "Sesiones",     value: "sessions" },
        { label: "Familiares",   value: "family" },
        { label: "Docentes",     value: "teachers" },
        { label: "Grupos",       value: "groups" },
        { label: "Colecciones",  value: "collections" },
    ];

    const risk = riskConfig(student.risk);
    const familyRelations = student.familyRelations ?? [];

    const toggleExpand = (id: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const openEdit = (t: TrackingEntry) => {
        setEditTarget({ ...t, files: [...t.files] });
        setEditNotes(t.notes);
        setEditIsPrivate(t.isPrivate);
        setEditFile(null);
        setPendingDeleteIds([]);
        setEditOpen(true);
    };

    const markFileForDeletion = (id: string) => setPendingDeleteIds((prev) => [...prev, id]);
    const unmarkFileForDeletion = (id: string) => setPendingDeleteIds((prev) => prev.filter((i) => i !== id));

    const handleDelete = (trackingId: string) => {
        toast.confirmDelete("¿Eliminar este seguimiento?", () => {
            router.delete(`${baseUrl}/trackings/${trackingId}`, {
                onSuccess: () => toast.success("Seguimiento eliminado"),
            });
        });
    };

    const handleSaveEdit = () => {
        if (!editTarget || !editNotes.trim()) return;
        const payload: any = { notes: editNotes, is_private: editIsPrivate };
        if (editFile) payload.file = editFile;
        if (pendingDeleteIds.length > 0) payload.remove_file_ids = JSON.stringify(pendingDeleteIds);
        router.put(`${baseUrl}/trackings/${editTarget.id}`, payload, {
            forceFormData: true,
            onSuccess: () => {
                setEditOpen(false);
                setEditFile(null);
                setPendingDeleteIds([]);
                toast.success("Seguimiento guardado correctamente");
            },
        });
    };

    const handleToggleValidity = (session: GameSession) => {
        router.patch(`/api/game-sessions/${session.id}/is-valid`);
    };

    const handleAnalyzeInsight = async () => {
        setInsightLoading(true);

        try {
            const res = await axios.post(`/api/students/${student.id}/analyze-insight`);

            if (res.data.unchanged) {
                toast.info("No ha habido cambios en las métricas.");
                setInsightLoading(false);
                return;
            }

            if (res.data.updated) {
                toast.success("Insight global generado correctamente.");
                router.reload({ only: ['insights'], preserveUrl: true });
                return;
            }

            toast.success(res.data.message ?? "Insight generado.");
            router.reload({ only: ['insights'], preserveUrl: true });

        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Error al generar el insight.");
            }
        } finally {
            setInsightLoading(false);
        }
    };

    const hasCognitiveInsights = insights.some(
        (i) => i.type === "cognitive"
    );

    const hasGlobalInsights = insights.some(
        (i) => i.type === "global"
    );

    return (
        <MainLayout>
            <Head title={`Informe · ${student.name}`} />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col gap-6">
                <PageHeader
                    title="Informe del alumno"
                    description={`${student.name} · ${student.group}`}
                    action={<BackButton onClick={() => router.get(backUrl)} />}
                    actions={
                        canReferral ? (
                            <Button variant="primary" icon={<Heart size={16} />} iconPosition="left" onClick={() => setReferralOpen(true)}>
                                Derivar a Orientación
                            </Button>
                        ) : undefined
                    }
                />

                {/* ── Perfil del alumno ── */}
                <InfoSection>
                    <InfoItem icon={<div className="w-8 h-8 rounded-full bg-brand-surface flex items-center justify-center"><User size={14} className="text-brand-primary" /></div>}>
                        <span className="font-semibold text-text-main">{student.name}</span>
                    </InfoItem>
                    {risk && <Badge label={`Riesgo ${risk.label}`} variant={risk.variant} withDot />}
                    {student.email && <span>{student.email}</span>}
                    {familyRelations.length > 0 && (
                        <InfoItem icon={<User size={14} />}>
                            {familyRelations.length} {familyRelations.length === 1 ? "familiar" : "familiares"}
                        </InfoItem>
                    )}
                </InfoSection>

                <Card noPadding className="overflow-hidden outline-1 -outline-offset-1 outline-border-line rounded-2xl">
                    <div className="px-6 pt-4 border-b border-border-line bg-bg-app/30 w-full">
                        <Tabs options={tabs} value={activeTab} onChange={(v) => setActiveTab(v as ReportTab)} />
                    </div>

                    {/* ── Tab Trackings ── */}
                    {activeTab === "trackings" && (
                        <div className="flex flex-col w-full p-6 bg-bg-card">
                            {canManageTrackings && (
                                <div className="mb-8">
                                    <Button icon={<Plus size={16} />} iconPosition="left" onClick={() => router.get(`${baseUrl}/trackings/create`)}>
                                        Nuevo seguimiento
                                    </Button>
                                </div>
                            )}

                            {trackings.length === 0 ? (
                                <EmptyState icon={<FileText size={32} />} message="No hay seguimientos registrados." />
                            ) : (
                                <Timeline>
                                    {trackings.map((t) => (
                                        <TimelineEntry
                                            key={t.id}
                                            isOpen={expanded.has(t.id)}
                                            onToggle={() => toggleExpand(t.id)}
                                            headerLeft={<>
                                                <span className="text-sm font-bold text-text-main font-sans">{t.date}</span>
                                                <span className="text-xs text-text-muted font-sans">• {t.authorName}</span>
                                                {t.isPrivate ? <Lock size={12} className="text-text-muted" /> : <LockOpen size={12} className="text-brand-primary" />}
                                            </>}
                                            headerActions={t.canEdit && (
                                                <Button variant="ghost" className="h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); openEdit(t); }}>
                                                    <Pencil size={14} />
                                                </Button>
                                            )}
                                            preview={<p className="text-sm text-text-body font-sans truncate pr-10">{t.notes}</p>}
                                        >
                                            <div className="bg-bg-app/50 p-4 rounded-xl outline-1 -outline-offset-1 outline-border-line flex flex-col gap-3 mt-1">
                                                <p className="text-sm text-text-main leading-relaxed whitespace-pre-wrap font-sans">{t.notes}</p>
                                                {t.files.length > 0 && (
                                                    <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-border-line">
                                                        <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Archivos adjuntos</span>
                                                        {t.files.map(f => (
                                                            <div key={f.id} className="flex items-center justify-between px-3 py-2 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                                                                <div className="flex items-center gap-2">
                                                                    <FileText size={14} className="text-text-muted" />
                                                                    <span className="text-xs font-semibold text-text-main">{f.name}</span>
                                                                </div>
                                                                <Button variant="ghost" className="h-6 w-6 p-0" onClick={() => window.open(f.url, "_blank")}><Download size={13} /></Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </TimelineEntry>
                                    ))}
                                </Timeline>
                            )}
                        </div>
                    )}

                    {/* ── Tab Insights ── */}
                    {activeTab === "insights" && (
                        <div className="flex flex-col w-full p-6 bg-bg-card">
                            {canEdit && (
                                <div className="flex items-center gap-3 mb-8">
                                    <Button variant="primary" icon={<BarChart2 size={16} />} iconPosition="left" onClick={handleAnalyzeInsight}>
                                        Generar Insight con IA
                                    </Button>
                                    {hasGlobalInsights && (
                                        <Button variant="secondary" icon={<FileText size={16} />} iconPosition="left" onClick={() => setReportModalOpen(true)}>
                                            Generar Report
                                        </Button>
                                    )}
                                </div>
                            )}

                            {insights.length === 0 ? (
                                <EmptyState icon={<BarChart2 size={32} />} message="No hay insights generados para este alumno." />
                            ) : (
                                <Timeline variant="brand">
                                    {insights.map((i) => (
                                        <TimelineEntry
                                            key={i.id}
                                            isOpen={expanded.has(i.id)}
                                            onToggle={() => toggleExpand(i.id)}
                                            dotVariant="surface"
                                            headerLeft={<>
                                                <span className="text-sm font-bold text-brand-primary font-sans">{i.date}</span>
                                                <Badge label={i.type === "cognitive" ? "Cognitivo" : "Global"} variant="blue" withDot={false} />
                                            </>}
                                            preview={<p className="text-sm text-text-body font-sans truncate pr-10">{i.content}</p>}
                                        >
                                            <div className="bg-brand-surface/30 p-4 rounded-xl outline-1 -outline-offset-1 outline-brand-primary/20 mt-1">
                                                <p className="text-sm text-text-main leading-relaxed whitespace-pre-wrap font-sans">{i.content}</p>
                                            </div>
                                        </TimelineEntry>
                                    ))}
                                </Timeline>
                            )}
                        </div>
                    )}

                    {/* ── Tab Sesiones de Juego ── */}
                    {activeTab === "sessions" && (
                        <div className="overflow-x-auto w-full">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border-line bg-bg-app/50">
                                        <th className="text-left px-6 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Juego</th>
                                        <th className="text-left px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Colección</th>
                                        <th className="text-center px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Tiempo</th>
                                        <th className="text-center px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Errores</th>
                                        <th className="text-left px-4 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Fecha</th>
                                        <th className="text-center px-6 py-4 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Válida</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border-line bg-bg-card">
                                    {gameSessions.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="py-16 text-center text-text-muted text-sm italic font-sans">
                                                Sin sesiones de juego registradas
                                            </td>
                                        </tr>
                                    ) : (
                                        gameSessions.map((s) => (
                                            <tr key={s.id} className="hover:bg-bg-app/50 transition-colors">
                                                <td className="px-6 py-4 font-bold text-text-main font-sans">{s.game}</td>
                                                <td className="px-4 py-4 text-text-body font-sans">{s.collection}</td>
                                                <td className="px-4 py-4 text-center text-text-body font-sans">{formatTime(s.time)}</td>
                                                <td className="px-4 py-4 text-center font-semibold font-sans">{s.errors}</td>
                                                <td className="px-4 py-4 text-text-muted font-sans text-xs">{s.date}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={s.is_valid}
                                                        disabled={!canEdit}
                                                        onChange={() => canEdit && handleToggleValidity(s)}
                                                        className="w-4 h-4 accent-brand-primary cursor-pointer disabled:cursor-default disabled:opacity-50"
                                                    />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* ── Tab Familia y Docentes ── */}
                    {(activeTab === "family" || activeTab === "teachers") && (
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-bg-app/20 w-full">
                            {(activeTab === "family" ? familyRelations : academicTeachers).length === 0 ? (
                                <div className="col-span-full">
                                    <EmptyState icon={<User size={24} />} message="Sin registros" />
                                </div>
                            ) : (
                                (activeTab === "family" ? familyRelations : academicTeachers).map((person: any) => (
                                    <EntityCard
                                        key={person.id}
                                        icon={person.role === "teacher" ? <GraduationCap size={18} /> : <User size={18} />}
                                        name={person.name}
                                        subtitle={person.email}
                                        badge={<Badge label={activeTab === "family" ? person.relationshipType : (person.role === "teacher" ? "Profesor" : "Orientador")} variant="gray" withDot={false} />}
                                    />
                                ))
                            )}
                        </div>
                    )}

                    {/* ── Tab Grupos ── */}
                    {activeTab === "groups" && (
                        <div className="p-6 flex flex-col gap-3 bg-bg-app/20 w-full">
                            {studentGroups.length === 0 ? (
                                <EmptyState icon={<Users size={24} />} message="El alumno no pertenece a ningún grupo." />
                            ) : (
                                studentGroups.map((g) => (
                                    <EntityCard
                                        key={g.id}
                                        icon={<Users size={18} />}
                                        name={g.name}
                                        subtitle={g.teachers ?? undefined}
                                        badge={g.viaAd ? <Badge label="via Microsoft" variant="gray" withDot={false} /> : undefined}
                                    />
                                ))
                            )}
                        </div>
                    )}

                    {/* ── Tab Colecciones ── */}
                    {activeTab === "collections" && (
                        <div className="p-6 flex flex-col gap-6 w-full bg-bg-app/20">
                            {canManageCollections && (
                                <CollectionSearch
                                    onPick={addIndividual}
                                    excludeIds={[...groupCols.map((c) => c.id), ...currentIndividual.map((c) => c.id)]}
                                />
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Grupo */}
                                <div className="flex flex-col gap-3">
                                    <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2">
                                        Asignadas por el grupo
                                    </span>
                                    {groupCols.length === 0 ? (
                                        <EmptyState icon={<BookOpen size={24} />} message="Sin colecciones de grupo" />
                                    ) : (
                                        <div className="flex flex-col gap-2">
                                            {groupCols.map((c) => (
                                                <CollectionItem
                                                    key={c.id}
                                                    name={c.name}
                                                    dueDate={c.dueDate}
                                                    subtitle={c.groupName}
                                                    muted
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Individuales */}
                                <div className="flex flex-col gap-3">
                                    <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans border-b border-border-line pb-2">
                                        Asignadas individualmente
                                    </span>
                                    {currentIndividual.length === 0 ? (
                                        <p className="text-sm text-text-muted italic py-2">Sin colecciones individuales</p>
                                    ) : (
                                        <div className="flex flex-col gap-2">
                                            {currentIndividual.map((c) => (
                                                <CollectionItem
                                                    key={c.id}
                                                    name={c.name}
                                                    dueDate={c.dueDate}
                                                    onRemove={canManageCollections ? () => removeIndividual(c.id) : undefined}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {canManageCollections && hasPendingColChanges && (
                                <div className="flex justify-end gap-3 pt-4 border-t border-border-line">
                                    <Button variant="ghost" onClick={() => setPendingCols(null)}>Deshacer cambios</Button>
                                    <Button variant="primary" onClick={saveCollections}>Guardar asignaciones</Button>
                                </div>
                            )}
                        </div>
                    )}
                </Card>
            </div>

            {/* ── SlideOver de Derivación ── */}
            {canReferral && (
                <SlideOver isOpen={referralOpen} onClose={() => { setReferralOpen(false); setReferralForm(REFERRAL_EMPTY); }} title="Derivar a Orientación" description={`Alumno: ${student.name}`} width="md"
                    footer={
                        <div className="flex justify-between w-full">
                            <div />
                            <div className="flex gap-2">
                                <Button variant="ghost" onClick={() => { setReferralOpen(false); setReferralForm(REFERRAL_EMPTY); }}>Cancelar</Button>
                                <Button disabled={!referralForm.reason.trim()} onClick={submitReferral}>Enviar derivación</Button>
                            </div>
                        </div>
                    }
                >
                    <div className="flex flex-col gap-6 p-1">
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-text-main uppercase tracking-widest font-sans">Tipo de contacto</label>
                            <div className="grid grid-cols-3 gap-2 bg-bg-app p-1 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                {(["chat", "appointment", "general"] as const).map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setReferralForm(f => ({ ...f, type: t }))}
                                        className={`py-2 rounded-lg text-xs font-bold font-sans transition-all ${referralForm.type === t ? "bg-bg-card shadow-sm text-text-main" : "text-text-muted hover:text-text-main"}`}
                                    >
                                        {t === "chat" ? "Chat" : t === "appointment" ? "Cita" : "General"}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-text-main uppercase tracking-widest font-sans">Urgencia</label>
                            <div className="grid grid-cols-2 gap-2 bg-bg-app p-1 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                                {(["normal", "high"] as const).map((u) => (
                                    <button
                                        key={u}
                                        type="button"
                                        onClick={() => setReferralForm(f => ({ ...f, urgency: u }))}
                                        className={`py-2 rounded-lg text-xs font-bold font-sans transition-all ${
                                            referralForm.urgency === u
                                                ? (u === "high" ? "bg-state-error text-white shadow-sm" : "bg-bg-card shadow-sm text-text-main")
                                                : "text-text-muted hover:text-text-main"
                                        }`}
                                    >
                                        {u === "normal" ? "Normal" : "Alta Urgencia"}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-text-main uppercase tracking-widest font-sans">
                                Motivo <span className="text-state-error">*</span>
                            </label>
                            <TextArea
                                rows={6}
                                maxLength={500}
                                placeholder="Describe el motivo de la derivación de forma clara..."
                                value={referralForm.reason}
                                onChange={(e) => setReferralForm(f => ({ ...f, reason: e.target.value }))}
                            />
                        </div>
                    </div>
                </SlideOver>
            )}

            {/* ── SlideOver de Edición de Tracking ── */}
            <SlideOver isOpen={editOpen} onClose={() => setEditOpen(false)} title="Editar seguimiento" description={editTarget?.date ?? ""} width="md"
                footer={
                    <div className="flex justify-between w-full">
                        {editTarget?.id ? <Button variant="danger-icon" icon={<Trash2 size={16} />} aria-label="Eliminar" onClick={() => handleDelete(editTarget.id)} /> : <div/>}
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancelar</Button>
                            <Button onClick={handleSaveEdit} disabled={!editNotes.trim()}>Guardar cambios</Button>
                        </div>
                    </div>
                }
            >
                <div className="flex flex-col gap-6 p-1">
                    <TextArea label="Observaciones" rows={6} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Escribe las observaciones..." />

                    <div className="flex flex-col gap-2 bg-bg-app/50 p-4 rounded-xl outline-1 -outline-offset-1 outline-border-line">
                        <span className="text-sm font-bold text-text-main font-sans">Visibilidad</span>
                        <VisibilityToggle
                            value={editIsPrivate}
                            onChange={setEditIsPrivate}
                            privateLabel="Oculto para el resto del equipo"
                            publicLabel="Visible para el equipo SOP"
                        />
                    </div>

                    {editTarget && editTarget.files.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <span className="text-xs font-bold text-text-muted uppercase tracking-widest font-sans">Archivos adjuntos</span>
                            {editTarget.files.map((f) => {
                                const marked = pendingDeleteIds.includes(f.id);
                                return (
                                    <div key={f.id} className={`flex items-center justify-between px-4 py-3 rounded-xl outline-1 -outline-offset-1 transition-all ${marked ? "bg-state-error-subtle/30 outline-state-error/30 opacity-60" : "bg-bg-card outline-border-line"}`}>
                                        <div className="flex items-center gap-3 min-w-0">
                                            <FileText size={16} className="text-text-muted shrink-0" />
                                            <span className={`text-sm font-semibold text-text-main truncate ${marked ? "line-through" : ""}`}>{f.name}</span>
                                        </div>
                                        <div className="flex gap-1 shrink-0">
                                            {!marked && <Button variant="ghost" className="w-8 h-8 p-0" onClick={() => window.open(f.url, "_blank")}><Download size={14}/></Button>}
                                            <Button variant="ghost" className={`w-8 h-8 p-0 ${marked ? 'text-text-main' : 'text-state-error hover:bg-state-error-subtle'}`} onClick={() => marked ? unmarkFileForDeletion(f.id) : markFileForDeletion(f.id)}>
                                                {marked ? <X size={14}/> : <Trash2 size={14}/>}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <FileUploader
                        file={editFile}
                        onFileChange={setEditFile}
                        label="Añadir PDF"
                    />
                </div>
            </SlideOver>

            <GenerateReportModal
                studentId={student.id}
                isOpen={reportModalOpen}
                onClose={() => setReportModalOpen(false)}
                onSuccess={(msg) => {
                    toast.success(msg);
                    setReportModalOpen(false);
                }}
                onError={(msg) => {
                    toast.error(msg);
                    setReportModalOpen(false);
                }}
            />
        </MainLayout>
    );
}
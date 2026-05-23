import { useState, useRef } from "react";
import { router } from "@inertiajs/react";
import {
    ChevronDown,
    ChevronRight,
    Pencil,
    Trash2,
    Plus,
    Download,
    FileText,
    BarChart2,
    AlertTriangle,
    ArrowLeft,
    Paperclip,
    X,
} from "lucide-react";
import axios from 'axios';
import MainLayout from "@/Layouts/MainLayout";
import { Head } from "@inertiajs/react";
import { PageHeader } from "@/Components/shared/PageHeader";
import { Tabs } from "@/Components/shared/Tabs";
import { Button } from "@/Components/ui/Button";
import { Card } from "@/Components/ui/Card";
import { SlideOver } from "@/Components/ui/SlideOver";
import { TextArea } from "@/Components/ui/TextArea";
import { Badge } from "../ui/Badge";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface TrackingFile {
    id: string;
    name: string;
    type: string;
    url: string;
}

export interface TrackingEntry {
    id: string;
    date: string;
    notes: string;
    files: TrackingFile[];
}

export interface InsightEntry {
    id: string;
    content: string;
    date: string;
    type?: string;
    outdated?: boolean;
}

export interface GameSession {
    id: string;
    game: string;
    collection: string;
    time: number;
    errors: number;
    date: string;
    is_valid: boolean;
}

export interface ReportStudent {
    id: string;
    name: string;
    email: string;
    group: string;
}

export interface StudentReportTemplateProps {
    student: ReportStudent;
    trackings: TrackingEntry[];
    insights: InsightEntry[];
    gameSessions: GameSession[];
    canEdit: boolean;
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

// ─── Template ─────────────────────────────────────────────────────────────────

export default function StudentReportTemplate({
    student,
    trackings,
    insights,
    gameSessions,
    canEdit,
    backUrl,
    baseUrl,
}: StudentReportTemplateProps) {
    type ReportTab = "trackings" | "sessions" | "insights";

    const [activeTab, setActiveTab] = useState<ReportTab>("trackings");
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [editOpen, setEditOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<TrackingEntry | null>(null);
    const [editNotes, setEditNotes] = useState("");
    const [editFile, setEditFile] = useState<File | null>(null);
    const [pendingDeleteIds, setPendingDeleteIds] = useState<string[]>([]);
    const editFileRef = useRef<HTMLInputElement>(null);
    const [insightMessage, setInsightMessage] = useState<string | null>(null);
    const [insightLoading, setInsightLoading] = useState(false);
    const [unchanged, setUnchanged] = useState(false);

    const tabs = [
        { label: "Trackings", value: "trackings" },
        { label: "Insights", value: "insights" },
        { label: "Sesiones de Juego", value: "sessions" },
    ];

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
        setEditFile(null);
        setPendingDeleteIds([]);
        if (editFileRef.current) editFileRef.current.value = "";
        setEditOpen(true);
    };

    const markFileForDeletion = (fileId: string) => {
        setPendingDeleteIds((prev) => [...prev, fileId]);
    };

    const unmarkFileForDeletion = (fileId: string) => {
        setPendingDeleteIds((prev) => prev.filter((id) => id !== fileId));
    };

    const clearEditFile = () => {
        setEditFile(null);
        if (editFileRef.current) editFileRef.current.value = "";
    };

    const handleDelete = (trackingId: string) => {
        if (!confirm("¿Eliminar este seguimiento?")) return;
        router.delete(`${baseUrl}/trackings/${trackingId}`);
    };

    const handleSaveEdit = () => {
        if (!editTarget || !editNotes.trim()) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = { notes: editNotes };
        if (editFile) payload.file = editFile;
        if (pendingDeleteIds.length > 0)
            payload.remove_file_ids = JSON.stringify(pendingDeleteIds);
        router.put(`${baseUrl}/trackings/${editTarget.id}`, payload, {
            forceFormData: true,
            onSuccess: () => {
                setEditOpen(false);
                setEditFile(null);
                setPendingDeleteIds([]);
            },
        });
    };

    const handleToggleValidity = (session: GameSession) => {
        router.patch(`/api/game-sessions/${session.id}/is-valid`);
    };

    const handleAnalyzeInsight = async () => {
        setInsightLoading(true);
        setInsightMessage(null);

        try {
            const res = await axios.post(`/api/students/${student.id}/analyze-insight`);

            if (res.data.unchanged) {
                setInsightMessage("No ha habido cambios en las métricas.");
                setInsightLoading(false);
                return;
            }

            if (res.data.updated) {
                setInsightMessage("Insight global generado correctamente.");
                router.reload({ only: ['insights'], preserveUrl: true });
                return;
            }

            setInsightMessage(res.data.message ?? "Insight generado.");
            router.reload({ only: ['insights'], preserveUrl: true });

        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.data?.message) {
                setInsightMessage(error.response.data.message);
            } else {
                setInsightMessage("Error al generar el insight.");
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

            <PageHeader
                title="Informe del alumno"
                description={`${student.name} · ${student.group}`}
                action={
                    <button
                        onClick={() => router.get(backUrl)}
                        className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                }
            />

            {insightMessage && (
                <div className="px-6 py-3 bg-bg-card border border-border-line text-text-primary rounded mb-4">
                    {insightMessage}
                </div>
            )}

            {/* Aplicado outline en vez de borde/sombra según estilo Soft UI */}
            <Card
                noPadding
                className="overflow-hidden outline-1 -outline-offset-1 outline-border-line"
            >
                {/* Tabs */}
                <div className="px-6 pt-4 border-b border-border-line bg-bg-card">
                    <Tabs
                        options={tabs}
                        value={activeTab}
                        onChange={(v) => setActiveTab(v as ReportTab)}
                    />
                </div>

                {/* ── Tab Trackings ── */}
                {activeTab === "trackings" && (
                    <div className="flex flex-col w-full min-w-0">
                        {canEdit && (
                            <div className="flex items-center gap-3 px-6 py-4 border-b border-border-line bg-bg-app">
                                <Button
                                    icon={<Plus size={16} />}
                                    iconPosition="left"
                                    onClick={() =>
                                        router.get(
                                            `${baseUrl}/trackings/create`,
                                        )
                                    }
                                >
                                    Añadir
                                </Button>
                            </div>
                        )}

                        <div className="divide-y divide-border-line w-full">
                            {trackings.length === 0 ? (
                                <div className="py-16 flex flex-col items-center gap-2 text-text-muted">
                                    <AlertTriangle
                                        size={28}
                                        className="opacity-40"
                                    />
                                    <p className="text-sm italic">
                                        Sin seguimientos registrados
                                    </p>
                                </div>
                            ) : (
                                trackings.map((t) => {
                                    const isOpen = expanded.has(t.id);
                                    return (
                                        <div
                                            key={t.id}
                                            className="bg-bg-card w-full"
                                        >
                                            {/* Cabecera del acordeón protegida con justify-between */}
                                            <div
                                                className="flex items-center justify-between gap-4 px-6 py-4 cursor-pointer select-none hover:bg-bg-app transition-colors w-full"
                                                onClick={() =>
                                                    toggleExpand(t.id)
                                                }
                                            >
                                                {/* Bloque Izquierdo: Chevron, Fecha y Texto truncado */}
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <span className="text-text-muted shrink-0">
                                                        {isOpen ? (
                                                            <ChevronDown
                                                                size={16}
                                                            />
                                                        ) : (
                                                            <ChevronRight
                                                                size={16}
                                                            />
                                                        )}
                                                    </span>
                                                    <span className="text-sm font-semibold text-text-main font-sans w-28 shrink-0">
                                                        {t.date}
                                                    </span>
                                                    {!isOpen && (
                                                        <p className="flex-1 min-w-0 text-sm text-text-body font-sans truncate">
                                                            {t.notes}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Bloque Derecho: Botones fijos (No se empujarán fuera) */}
                                                {canEdit && (
                                                    <div
                                                        className="flex items-center gap-1 shrink-0"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        <Button
                                                            variant="icon-only"
                                                            icon={
                                                                <Pencil
                                                                    size={15}
                                                                />
                                                            }
                                                            aria-label="Editar"
                                                            onClick={() =>
                                                                openEdit(t)
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Contenido expandido */}
                                            {isOpen && (
                                                <div className="px-6 pb-5 pt-4 bg-bg-app border-t border-border-line">
                                                    <div className="px-4 py-3 mb-4 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                                                        <p className="text-sm text-text-body leading-relaxed whitespace-pre-wrap wrap-break-word font-sans">
                                                            {t.notes}
                                                        </p>
                                                    </div>
                                                    {t.files.length > 0 && (
                                                        <div className="flex flex-col gap-2">
                                                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                                                                Archivos
                                                                adjuntos
                                                            </span>
                                                            {t.files.map(
                                                                (f) => (
                                                                    <div
                                                                        key={
                                                                            f.id
                                                                        }
                                                                        className="flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line"
                                                                    >
                                                                        <div className="flex items-center gap-3 min-w-0">
                                                                            <span className="text-lg shrink-0">
                                                                                <FileText
                                                                                    size={
                                                                                        16
                                                                                    }
                                                                                />
                                                                            </span>
                                                                            <span className="text-sm font-medium text-text-main truncate">
                                                                                {
                                                                                    f.name
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <Button
                                                                            variant="icon-only"
                                                                            icon={
                                                                                <Download
                                                                                    size={
                                                                                        15
                                                                                    }
                                                                                />
                                                                            }
                                                                            aria-label="Descargar"
                                                                            onClick={() =>
                                                                                window.open(
                                                                                    f.url,
                                                                                    "_blank",
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* ── Tab Insights ── */}
                {activeTab === "insights" && (
                    <div className="flex flex-col w-full min-w-0">
                        {canEdit && (
                            <div className="flex items-center gap-3 px-6 py-4 border-b border-border-line bg-bg-app">
                                <Button
                                    onClick={handleAnalyzeInsight}
                                    disabled={insightLoading || unchanged || !hasCognitiveInsights}
                                    icon={<BarChart2 size={16} />}
                                    iconPosition="left"
                                >
                                    {insightLoading ? 'Analizando...' : 'Analizar con Ensō Insight'}
                                </Button>
                                <Button
                                    variant="secondary"
                                    icon={<FileText size={16} />}
                                    iconPosition="left"
                                    onClick={() => { alert('Se ha generado un reporte.') }}
                                    disabled={!hasGlobalInsights}
                                >
                                    Generar reporte
                                </Button>
                            </div>
                        )}

                        <div className="divide-y divide-border-line w-full">
                            {insights.length === 0 ? (
                                <div className="py-16 flex flex-col items-center gap-2 text-text-muted">
                                    <AlertTriangle
                                        size={28}
                                        className="opacity-40"
                                    />
                                    <p className="text-sm italic">
                                        Sin insights registrados
                                    </p>
                                </div>
                            ) : (
                                insights.map((i) => {
                                    const isOpen = expanded.has(i.id);

                                    return (
                                        <div key={i.id} className="bg-bg-card w-full">
                                            <div
                                                className="flex items-center justify-between gap-4 px-6 py-4 cursor-pointer select-none hover:bg-bg-app transition-colors w-full"
                                                onClick={() => toggleExpand(i.id)}
                                            >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <span className="text-text-muted shrink-0">
                                                        {isOpen ? (
                                                            <ChevronDown size={16} />
                                                        ) : (
                                                            <ChevronRight size={16} />
                                                        )}
                                                    </span>

                                                    <span className="text-sm font-semibold text-text-main font-sans shrink-0">
                                                        {i.date}
                                                    </span>

                                                    {i.type && (
                                                        <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full font-sans ${
                                                            i.type === 'cognitive'
                                                                ? 'bg-brand-surface text-brand-primary'
                                                                : 'bg-bg-app text-text-muted'
                                                        }`}>
                                                            {i.type === 'cognitive' ? 'Cognitivo' : 'Global'}
                                                        </span>
                                                    )}

                                                    {i.outdated === true && (
                                                        <Badge
                                                            label="Desactualizado"
                                                            variant="yellow"
                                                            withDot={false}
                                                        />
                                                    )}

                                                    {!isOpen && (
                                                        <p className="flex-1 min-w-0 text-sm text-text-body font-sans truncate">
                                                            {i.content}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {isOpen && (
                                                <div className="px-6 pb-5 pt-4 bg-bg-app border-t border-border-line">
                                                    <div className="px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                                                        <p className="text-sm text-text-body leading-relaxed whitespace-pre-wrap wrap-break-word font-sans">
                                                            {i.content}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* ── Tab Sesiones de Juego ── */}
                {activeTab === "sessions" && (
                    <div className="overflow-x-auto w-full">
                        {/* FIX: min-w-full asegura que ocupe todo el ancho */}
                        <table className="min-w-full text-sm whitespace-nowrap">
                            <thead>
                                <tr className="border-b border-border-line bg-bg-app">
                                    <th className="text-left px-6 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">
                                        Juego
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider w-full">
                                        Colección
                                    </th>
                                    <th className="text-center px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">
                                        Tiempo
                                    </th>
                                    <th className="text-center px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">
                                        Errores
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">
                                        Fecha
                                    </th>
                                    <th className="text-center px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">
                                        Válida
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-line bg-bg-card">
                                {gameSessions.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-16 text-center text-text-muted text-sm italic"
                                        >
                                            Sin sesiones de juego registradas
                                        </td>
                                    </tr>
                                ) : (
                                    gameSessions.map((s) => (
                                        <tr
                                            key={s.id}
                                            className="hover:bg-bg-app transition-colors"
                                        >
                                            <td className="px-6 py-3 font-medium text-text-main">
                                                {s.game}
                                            </td>
                                            {/* La columna colección puede truncarse si es muy larga, ocupará el resto del ancho */}
                                            <td className="px-4 py-3 text-text-body whitespace-normal break-words min-w-[200px]">
                                                {s.collection}
                                            </td>
                                            <td className="px-4 py-3 text-center text-text-body">
                                                {formatTime(s.time)}
                                            </td>
                                            <td className="px-4 py-3 text-center text-text-body">
                                                {s.errors}
                                            </td>
                                            <td className="px-4 py-3 text-text-muted">
                                                {s.date}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={s.is_valid}
                                                    disabled={!canEdit}
                                                    onChange={() =>
                                                        canEdit &&
                                                        handleToggleValidity(s)
                                                    }
                                                    className="w-4 h-4 accent-brand-primary cursor-pointer disabled:cursor-default disabled:opacity-60"
                                                />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* ── Slide-Over de edición ── */}
            <SlideOver
                isOpen={editOpen}
                onClose={() => setEditOpen(false)}
                title="Editar seguimiento"
                description={editTarget?.date ?? ""}
                width="md"
                footer={
                    <div className="flex justify-between w-full">
                        {editTarget?.id && (
                            <Button
                                variant="danger-icon"
                                icon={<Trash2 size={15} />}
                                aria-label="Eliminar"
                                onClick={() => handleDelete(editTarget?.id)}
                            />
                        )}
                        <div className="flex gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setEditOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleSaveEdit}
                            disabled={!editNotes.trim()}
                        >
                            Guardar cambios
                        </Button>
                        </div>
                        
                    </div>
                }
            >
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1.5 px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                Alumno
                            </span>
                            <span className="text-sm font-semibold text-text-main font-sans truncate">
                                {student.name}
                            </span>
                        </div>
                        <div className="flex flex-col gap-1.5 px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                Fecha
                            </span>
                            <span className="text-sm font-semibold text-text-main font-sans">
                                {editTarget?.date}
                            </span>
                        </div>
                    </div>
                    <TextArea
                        label="Observaciones"
                        rows={6}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Escribe las observaciones..."
                    />

                    {/* Archivos adjuntos existentes */}
                    {editTarget && editTarget.files.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <span className="text-xs font-semibold text-text-muted uppercase tracking-wider font-sans">
                                Archivos adjuntos
                            </span>
                            {editTarget.files.map((f) => {
                                const markedForDeletion =
                                    pendingDeleteIds.includes(f.id);
                                return (
                                    <div
                                        key={f.id}
                                        className={`flex items-center justify-between px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 transition-opacity ${markedForDeletion ? "opacity-40 outline-state-error" : "outline-border-line"}`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <FileText
                                                size={16}
                                                className="text-text-muted shrink-0"
                                            />
                                            <span
                                                className={`text-sm font-medium text-text-main truncate ${markedForDeletion ? "line-through" : ""}`}
                                            >
                                                {f.name}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {!markedForDeletion && (
                                                <Button
                                                    variant="icon-only"
                                                    icon={
                                                        <Download size={15} />
                                                    }
                                                    aria-label="Descargar"
                                                    onClick={() =>
                                                        window.open(
                                                            f.url,
                                                            "_blank",
                                                        )
                                                    }
                                                />
                                            )}
                                            <Button
                                                variant={
                                                    markedForDeletion
                                                        ? "icon-only"
                                                        : "danger-icon-rounded"
                                                }
                                                icon={
                                                    markedForDeletion ? (
                                                        <X size={15} />
                                                    ) : (
                                                        <Trash2 size={15} />
                                                    )
                                                }
                                                aria-label={
                                                    markedForDeletion
                                                        ? "Deshacer eliminación"
                                                        : "Marcar para eliminar"
                                                }
                                                onClick={() =>
                                                    markedForDeletion
                                                        ? unmarkFileForDeletion(
                                                              f.id,
                                                          )
                                                        : markFileForDeletion(
                                                              f.id,
                                                          )
                                                }
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Adjuntar nuevo PDF */}
                    <div className="flex flex-col gap-2">
                        <span className="text-sm font-medium text-text-body font-sans">
                            Adjuntar PDF
                        </span>
                        {editFile ? (
                            <div className="flex items-center gap-3 px-4 py-3 bg-bg-card rounded-lg outline-1 -outline-offset-1 outline-border-line">
                                <span className="text-lg shrink-0">
                                    <FileText size={16} />
                                </span>
                                <span className="flex-1 min-w-0 text-sm font-medium text-text-main truncate">
                                    {editFile.name}
                                </span>
                                <button
                                    type="button"
                                    onClick={clearEditFile}
                                    className="text-text-muted hover:text-state-error transition-colors p-1 rounded shrink-0"
                                >
                                    <X size={15} />
                                </button>
                            </div>
                        ) : (
                            <label className="flex items-center gap-3 px-4 py-3 bg-bg-app rounded-lg outline-1 -outline-offset-1 outline-dashed outline-border-line cursor-pointer hover:bg-bg-card hover:outline-brand-primary transition-colors">
                                <Paperclip
                                    size={16}
                                    className="text-text-muted shrink-0"
                                />
                                <span className="text-sm text-text-muted font-sans">
                                    Seleccionar PDF (máx. 10 MB)
                                </span>
                                <input
                                    ref={editFileRef}
                                    type="file"
                                    accept="application/pdf"
                                    className="hidden"
                                    onChange={(e) =>
                                        setEditFile(e.target.files?.[0] ?? null)
                                    }
                                />
                            </label>
                        )}
                    </div>
                </div>
            </SlideOver>
        </MainLayout>
    );
}

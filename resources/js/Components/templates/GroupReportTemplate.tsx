import { useState } from "react";
import { router } from "@inertiajs/react";
import {
    Sun,
    Cloud,
    User,
    BookOpen,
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
import { BackButton } from "@/Components/ui/BackButton";
import { EmptyState } from "@/Components/shared/EmptyState";
import { CollectionSearch } from "@/Components/shared/CollectionSearch";
import { CollectionItem } from "@/Components/shared/CollectionItem";
import { InfoSection, InfoItem } from "@/Components/shared/InfoSection";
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

// ─── Tipos locales ────────────────────────────────────────────────────────────

interface CollectionSummary {
    id: string;
    name: string;
    dueDate: string | null;
    gamesCount: number;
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
                    action={<BackButton onClick={() => router.get(backUrl)} />}
                />

                {/* ── Perfil del grupo ── */}
                <InfoSection>
                    <InfoItem icon={<div className="w-8 h-8 rounded-full bg-brand-surface flex items-center justify-center"><User size={14} className="text-brand-primary" /></div>}>
                        <span className="font-semibold text-text-main">{group.studentsCount} {group.studentsCount === 1 ? "alumno" : "alumnos"}</span>
                    </InfoItem>
                    {group.teachers.length > 0 && (
                        <InfoItem icon={<GraduationCap size={16} className="text-text-muted" />}>
                            <span>{group.teachers.map(t => t.name).join(", ")}</span>
                        </InfoItem>
                    )}
                    {group.climate != null && (
                        <InfoItem icon={group.climate === "sunny" ? <Sun size={16} className="text-state-success" /> : <Cloud size={16} className="text-state-warning" />}>
                            <span className="text-text-main font-medium">{group.climate === "sunny" ? "Clima positivo" : "Clima variable"}</span>
                        </InfoItem>
                    )}
                    {group.risk && (group.risk.low + group.risk.medium + group.risk.high) > 0 && (
                        <div className="flex items-center gap-1.5">
                            <Badge label={String(group.risk.low)}    variant="green"  withDot={false} />
                            <Badge label={String(group.risk.medium)} variant="yellow" withDot={false} />
                            <Badge label={String(group.risk.high)}   variant="red"    withDot={false} />
                        </div>
                    )}
                </InfoSection>

                <Card noPadding className="overflow-hidden outline-1 -outline-offset-1 outline-border-line rounded-2xl">
                    <div className="px-6 pt-4 border-b border-border-line bg-bg-app/30 w-full">
                        <Tabs options={tabs} value={activeTab} onChange={v => setActiveTab(v as GroupTab)} />
                    </div>

                    {/* ── Tab Miembros ── */}
                    {activeTab === "members" && (
                        <div className="overflow-x-auto w-full">
                            {members.length === 0 ? (
                                <EmptyState icon={<User size={32} />} message="No hay alumnos en este grupo." className="py-20" />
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
                                <EmptyState icon={<BookOpen size={32} />} message="No hay colecciones asignadas." className="py-16 bg-bg-app/30 rounded-xl outline-1 -outline-offset-1 outline-border-line" />
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {currentCols.map(c => (
                                        <CollectionItem
                                            key={c.id}
                                            name={c.name}
                                            dueDate={c.dueDate}
                                            onRemove={canManageCollections ? () => removeCollection(c.id) : undefined}
                                        />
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
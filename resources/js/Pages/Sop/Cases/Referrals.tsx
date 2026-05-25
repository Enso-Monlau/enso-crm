import React from "react";
import { router, Head } from "@inertiajs/react";
import {
    AlertTriangle,
    Check,
    X,
    MessageCircle,
    Calendar,
    Layers,
    Inbox,
} from "lucide-react";
import { toast } from "@/lib/toast";
import MainLayout from "@/Layouts/MainLayout";
import { PageHeader } from "@/Components/shared/PageHeader";
import { Badge } from "@/Components/ui/Badge";
import { Pagination } from "@/Components/shared/Pagination";
import {
    Table,
    TableHeader,
    TableHead,
    TableBody,
    TableRow,
    TableCell,
} from "@/Components/ui/Table";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Referral {
    id: string;
    senderName: string;
    senderRole: "teacher" | "family" | "student";
    studentName: string;
    studentId: string;
    type: "chat" | "appointment" | "general";
    urgency: "normal" | "high";
    reason: string;
    status: "pending" | "pending_family" | "resolved" | "dismissed";
    createdAt: string;
}

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    referrals: Referral[];
    pagination: PaginationMeta;
    filters: { status: string };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const typeIcon = (type: Referral["type"]) => {
    if (type === "chat")
        return (
            <MessageCircle size={14} className="shrink-0 text-brand-primary" />
        );
    if (type === "appointment")
        return <Calendar size={14} className="shrink-0 text-state-warning" />;
    return <Layers size={14} className="shrink-0 text-state-info" />;
};

const typeLabel = (t: Referral["type"]) =>
    ({ chat: "Chat", appointment: "Cita", general: "General" })[t];
const statusMeta = (s: Referral["status"]) =>
    ({
        pending:        { label: "Pendiente",      variant: "yellow" as const },
        pending_family: { label: "En aprobación",  variant: "yellow" as const },
        resolved:       { label: "Resuelta",       variant: "green"  as const },
        dismissed:      { label: "Desestimada",    variant: "gray"   as const },
    })[s] ?? { label: s, variant: "gray" as const };

const STATUS_FILTERS = [
    { key: "all", label: "Todas" },
    { key: "pending", label: "Pendientes" },
    { key: "resolved", label: "Resueltas" },
    { key: "dismissed", label: "Desestimadas" },
] as const;

// ─── Componente ───────────────────────────────────────────────────────────────

export default function Referrals({ referrals, pagination, filters }: Props) {
    const applyFilter = (params: Record<string, string>) => {
        router.get(
            "/sop/cases/referrals",
            { ...filters, page: "1", ...params },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    return (
        <MainLayout>
            <Head title="Bandeja de Derivaciones" />

            <div className="max-w-7xl mx-auto pb-10 flex flex-col gap-6">
                <PageHeader
                    title="Bandeja de derivaciones"
                    description="Registro y triaje de los casos remitidos por el profesorado."
                />

                <div className="flex flex-col gap-4">
                    {/* Filtro de estado (Segmented Control) */}
                    <div className="flex items-center gap-1 p-1 bg-bg-app rounded-xl outline-1 -outline-offset-1 outline-border-line w-fit">
                        {STATUS_FILTERS.map((f) => {
                            const isActive =
                                (filters.status || "all") === f.key;
                            return (
                                <button
                                    key={f.key}
                                    type="button"
                                    onClick={() =>
                                        applyFilter({ status: f.key })
                                    }
                                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all font-sans ${
                                        isActive
                                            ? "bg-bg-card shadow-sm text-text-main"
                                            : "text-text-muted hover:text-text-main"
                                    }`}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Tabla Estilo Tickets */}
                    <div className="bg-bg-card rounded-2xl outline-1 -outline-offset-1 outline-border-line overflow-hidden shadow-sm">
                        <Table>
                            <TableHeader className="bg-bg-app/50">
                                <TableRow>
                                    <TableHead className="w-[30%] px-6 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">
                                        Estudiante y Remitente
                                    </TableHead>
                                    <TableHead className="w-[40%] text-xs font-bold text-text-muted uppercase tracking-widest font-sans">
                                        Detalles de derivación
                                    </TableHead>
                                    <TableHead className="w-[15%] text-xs font-bold text-text-muted uppercase tracking-widest font-sans">
                                        Estado
                                    </TableHead>
                                    <TableHead className="w-[15%] text-right px-6 text-xs font-bold text-text-muted uppercase tracking-widest font-sans">
                                        Registro
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {referrals.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={4}
                                            className="py-24"
                                        >
                                            <div className="flex flex-col items-center justify-center gap-4 text-text-muted">
                                                <div className="w-16 h-16 rounded-full bg-bg-app flex items-center justify-center outline-1 -outline-offset-1 outline-border-line">
                                                    <Inbox
                                                        size={28}
                                                        className="opacity-50"
                                                    />
                                                </div>
                                                <span className="text-sm font-medium font-sans">
                                                    No hay derivaciones con el
                                                    filtro seleccionado
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    referrals.map((ref) => {
                                        const sm = statusMeta(ref.status);
                                        const isUrgent =
                                            ref.urgency === "high" &&
                                            ref.status === "pending";

                                        return (
                                            <TableRow
                                                key={ref.id}
                                                className={`hover:bg-bg-app/50 transition-colors group relative ${isUrgent ? "bg-state-error-subtle/10" : ""}`}
                                            >
                                                {/* Columna 1: Estudiante y Remitente */}
                                                <TableCell className="px-6 py-4 align-top relative">
                                                    {/* Indicador visual de urgencia */}

                                                    <div className="flex flex-col gap-1 pr-4">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.get(
                                                                    `/sop/students/${ref.studentId}/report`,
                                                                )
                                                            }
                                                            className="text-sm font-bold text-text-main hover:text-brand-primary text-left transition-colors truncate font-sans"
                                                            title="Ver informe completo"
                                                        >
                                                            {ref.studentName}
                                                        </button>
                                                        <div className="flex items-center gap-1.5">
                                                            <Badge
                                                                label={ref.senderRole === "family" ? "Familia" : ref.senderRole === "student" ? "Alumno" : "Docente"}
                                                                variant={ref.senderRole === "family" ? "yellow" : ref.senderRole === "student" ? "green" : "blue"}
                                                                withDot={false}
                                                            />
                                                            <span className="text-xs text-text-muted truncate font-sans">
                                                                {ref.senderName}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                {/* Columna 2: Detalles (Contexto + Motivo) */}
                                                <TableCell className="py-4 align-top">
                                                    <div className="flex flex-col gap-2.5 pr-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex items-center gap-1.5 px-2 py-0.5 bg-bg-card rounded-md outline-1 -outline-offset-1 outline-border-line text-[11px] font-bold text-text-main uppercase tracking-wider font-sans shadow-sm">
                                                                {typeIcon(
                                                                    ref.type,
                                                                )}{" "}
                                                                {typeLabel(
                                                                    ref.type,
                                                                )}
                                                            </span>
                                                            {isUrgent && (
                                                                <span className="flex items-center gap-1 px-2 py-0.5 bg-state-error-subtle text-state-error rounded-md outline-1 -outline-offset-1 outline-state-error/30 text-[10px] font-bold uppercase tracking-wider font-sans">
                                                                    <AlertTriangle
                                                                        size={
                                                                            10
                                                                        }
                                                                        strokeWidth={
                                                                            3
                                                                        }
                                                                    />{" "}
                                                                    Alta
                                                                    Urgencia
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p
                                                            className="text-sm text-text-body font-sans line-clamp-2 leading-relaxed"
                                                            title={ref.reason}
                                                        >
                                                            {ref.reason}
                                                        </p>
                                                    </div>
                                                </TableCell>

                                                {/* Columna 3: Estado */}
                                                <TableCell className="py-4 align-top">
                                                    <Badge
                                                        label={sm.label}
                                                        variant={sm.variant}
                                                        withDot
                                                    />
                                                </TableCell>

                                                {/* Columna 4: Fecha y Acciones */}
                                                <TableCell className="text-right px-6 py-4 align-top">
                                                    <div className="flex flex-col items-end gap-2.5">
                                                        <span className="text-xs font-medium text-text-muted font-sans">
                                                            {ref.createdAt}
                                                        </span>

                                                        {ref.status ===
                                                            "pending" && (
                                                            <div className="flex items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        router.post(
                                                                            `/sop/referrals/${ref.id}/resolve`,
                                                                            {},
                                                                            {
                                                                                onSuccess:
                                                                                    () =>
                                                                                        toast.success(
                                                                                            "Derivación resuelta",
                                                                                        ),
                                                                            },
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-lg bg-bg-app hover:bg-state-success-subtle text-text-muted hover:text-state-success outline-1 -outline-offset-1 outline-border-line hover:outline-state-success/40 transition-all"
                                                                    title="Marcar como resuelta"
                                                                >
                                                                    <Check
                                                                        size={
                                                                            16
                                                                        }
                                                                        strokeWidth={
                                                                            2.5
                                                                        }
                                                                    />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        router.post(
                                                                            `/sop/referrals/${ref.id}/dismiss`,
                                                                            {},
                                                                            {
                                                                                onSuccess:
                                                                                    () =>
                                                                                        toast.info(
                                                                                            "Derivación desestimada",
                                                                                        ),
                                                                            },
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-lg bg-bg-app hover:bg-state-error-subtle text-text-muted hover:text-state-error outline-1 -outline-offset-1 outline-border-line hover:outline-state-error/40 transition-all"
                                                                    title="Desestimar"
                                                                >
                                                                    <X
                                                                        size={
                                                                            16
                                                                        }
                                                                        strokeWidth={
                                                                            2.5
                                                                        }
                                                                    />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>

                        {/* Paginación */}
                        {referrals.length > 0 && (
                            <div className="bg-bg-card border-t border-border-line flex items-center justify-between">
                                <Pagination
                                    currentPage={pagination.currentPage}
                                    totalItems={pagination.totalItems}
                                    pageSize={pagination.pageSize}
                                    onPageChange={(page) =>
                                        applyFilter({ page: String(page) })
                                    }
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}

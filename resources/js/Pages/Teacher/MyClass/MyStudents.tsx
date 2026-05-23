import React, { useState } from 'react';
import { router, Head, Link } from '@inertiajs/react';
import { Users, BookOpen, ArrowRight, Share2 } from 'lucide-react';
import { SlideOver } from '@/Components/ui/SlideOver';
import { Button } from '@/Components/ui/Button';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { UsersTable, UserData } from '@/Components/modules/UsersTable';
import {
    StudentSlideOver,
    StudentSlideOverData,
    TrackingEntry,
    StudentFile,
    FamilyRelation,
} from '@/Components/modules/StudentsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Card } from '@/Components/ui/Card';
import { Badge } from '@/Components/ui/Badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/Components/ui/Table';
import { toast } from '@/lib/toast';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface StudentData extends UserData {
    totalGames: number;
    completedGames: number;
    completionPct: number;
}

interface Props {
    students: StudentData[];
    pagination: PaginationMeta;
    filters: { search?: string };
}

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
}

interface ReferralForm {
    student_id: string;
    studentName: string;
    type: 'chat' | 'appointment' | 'general';
    urgency: 'normal' | 'high';
    reason: string;
}

type PageView = 'alumnos' | 'colecciones';

const riskBadge = (risk?: string | null) => {
    if (!risk) return null;
    const map: Record<string, { label: string; variant: 'red' | 'yellow' | 'green' }> = {
        high:   { label: 'Alto',  variant: 'red'    },
        medium: { label: 'Medio', variant: 'yellow' },
        low:    { label: 'Bajo',  variant: 'green'  },
    };
    const cfg = map[risk];
    return cfg ? <Badge label={cfg.label} variant={cfg.variant} withDot /> : null;
};

// ─── Componente ───────────────────────────────────────────────────────────────

const REFERRAL_EMPTY: ReferralForm = { student_id: '', studentName: '', type: 'general', urgency: 'normal', reason: '' };

export default function MyStudents({ students, pagination, filters }: Props) {
    const [search, setSearch]               = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail]               = useState<StudentDetail | null>(null);
    const [view, setView]                   = useState<PageView>('alumnos');
    const [referral, setReferral]           = useState<ReferralForm>(REFERRAL_EMPTY);
    const [referralOpen, setReferralOpen]   = useState(false);

    const openReferral = (idOrStudent: string | StudentData) => {
        const s = typeof idOrStudent === 'string'
            ? students.find(st => st.id === idOrStudent)
            : idOrStudent;
        if (!s) return;
        setReferral({ ...REFERRAL_EMPTY, student_id: s.id, studentName: s.name });
        setReferralOpen(true);
    };

    const submitReferral = () => {
        router.post('/teacher/referrals', {
            student_id: referral.student_id,
            type:       referral.type,
            urgency:    referral.urgency,
            reason:     referral.reason,
        }, {
            onSuccess: () => { setReferralOpen(false); setReferral(REFERRAL_EMPTY); toast.success('Derivación enviada al SOP'); },
        });
    };

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/my-class/students', { ...filters, page: '1', ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleViewStudent = (id: string) => {
        fetch(`/api/students/${id}`)
            .then((res) => res.json())
            .then((data: StudentDetail) => {
                setDetail(data);
                setSlideOverOpen(true);
            });
    };

    const viewToggle = (
        <div className="flex gap-1 p-1 bg-bg-app rounded-xl border border-border-line">
            <button
                onClick={() => setView('alumnos')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-colors ${
                    view === 'alumnos'
                        ? 'bg-bg-card text-text-main shadow-sm'
                        : 'text-text-muted hover:text-text-main'
                }`}
            >
                <Users size={14} />
                Alumnos
            </button>
            <button
                onClick={() => setView('colecciones')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold font-sans transition-colors ${
                    view === 'colecciones'
                        ? 'bg-bg-card text-text-main shadow-sm'
                        : 'text-text-muted hover:text-text-main'
                }`}
            >
                <BookOpen size={14} />
                Progreso
            </button>
        </div>
    );

    return (
        <MainLayout>
            <Head title="Mis alumnos" />

            <PageHeader
                title="Mis alumnos"
                description="Alumnado de los grupos bajo tu responsabilidad"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar alumno..."
                            variant="compact"
                        />
                    }
                    actions={viewToggle}
                />

                {view === 'alumnos' ? (
                    <Card className="py-1 px-0">
                        <UsersTable
                            users={students}
                            role="teacher"
                            onView={handleViewStudent}
                            onReport={(id) => router.get(`/teacher/students/${id}/report`)}
                            onReferral={openReferral}
                        />
                        <Pagination
                            currentPage={pagination.currentPage}
                            totalItems={pagination.totalItems}
                            pageSize={pagination.pageSize}
                            onPageChange={(page) => applyFilter({ page: String(page) })}
                        />
                    </Card>
                ) : (
                    <Card className="py-1 px-0 overflow-hidden">
                        <Table>
                            <TableHeader>
                                <tr>
                                    <TableHead className="px-6 w-2/5">Alumno</TableHead>
                                    <TableHead className="w-1/6">Grupo</TableHead>
                                    <TableHead className="w-1/6">Riesgo</TableHead>
                                    <TableHead className="w-1/4">Progreso</TableHead>
                                    <TableHead className="w-[5%] px-6" />
                                </tr>
                            </TableHeader>
                            <TableBody>
                                {students.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10 text-text-muted text-sm italic">
                                            No hay alumnos asignados
                                        </TableCell>
                                    </TableRow>
                                ) : students.map((s) => (
                                    <TableRow key={s.id} className="hover:bg-bg-app transition-colors">
                                        <TableCell className="px-6">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-semibold text-text-main text-sm font-sans">
                                                    {s.name}
                                                </span>
                                                <span className="text-text-muted text-xs font-sans">
                                                    {s.email}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-text-muted text-sm font-sans">
                                                {s.group ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            {riskBadge(s.risk) ?? <span className="text-text-muted text-xs">—</span>}
                                        </TableCell>
                                        <TableCell>
                                            {s.totalGames > 0 ? (
                                                <div className="flex flex-col gap-1.5 min-w-35">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-xs text-text-muted font-sans">
                                                            {s.completedGames} / {s.totalGames} ejercicios
                                                        </span>
                                                        <span className="text-xs font-bold text-text-main font-sans">
                                                            {s.completionPct}%
                                                        </span>
                                                    </div>
                                                    <div className="h-2 w-full rounded-full bg-bg-app overflow-hidden outline-1 -outline-offset-1 outline-border-line">
                                                        <div
                                                            className="h-full rounded-full bg-brand-primary transition-all duration-500 ease-out"
                                                            style={{ width: `${s.completionPct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-text-muted text-xs font-sans">Sin colecciones</span>
                                            )}
                                        </TableCell>
                                                        <TableCell className="text-right px-6">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openReferral(s)}
                                                    className="inline-flex items-center justify-center p-2 rounded-lg text-text-muted hover:text-state-warning hover:bg-state-warning-subtle transition-colors"
                                                    title={`Derivar a Orientación`}
                                                >
                                                    <Share2 size={16} />
                                                </button>
                                                <Link
                                                    href={`/teacher/students/${s.id}/report`}
                                                    className="inline-flex items-center justify-center p-2 rounded-lg text-text-muted hover:text-brand-primary hover:bg-brand-surface transition-colors"
                                                    title={`Ver informe de ${s.name}`}
                                                >
                                                    <ArrowRight size={18} />
                                                </Link>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        <Pagination
                            currentPage={pagination.currentPage}
                            totalItems={pagination.totalItems}
                            pageSize={pagination.pageSize}
                            onPageChange={(page) => applyFilter({ page: String(page) })}
                        />
                    </Card>
                )}
            </div>

            {detail && (
                <StudentSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    student={detail.student}
                    trackingEntries={detail.trackingEntries}
                    files={detail.files}
                    familyRelations={detail.familyRelations}
                    canAddTracking={false}
                    showTrackingTab={false}
                    showFilesTab={false}
                />
            )}

            {/* ── SlideOver de derivación a Orientación ── */}
            <SlideOver
                isOpen={referralOpen}
                onClose={() => setReferralOpen(false)}
                title="Derivar a Orientación"
                description={referral.studentName || 'Selecciona un alumno'}
                width="md"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setReferralOpen(false)}>
                            Cancelar
                        </Button>
                        <Button
                            disabled={!referral.reason.trim()}
                            onClick={submitReferral}
                        >
                            Enviar derivación
                        </Button>
                    </>
                }
            >
                <div className="flex flex-col gap-6">

                    {/* Tipo de contacto */}
                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                            Tipo de contacto
                        </label>
                        <div className="flex gap-2">
                            {(['chat', 'appointment', 'general'] as const).map(t => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setReferral(f => ({ ...f, type: t }))}
                                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold font-sans border-2 transition-colors ${
                                        referral.type === t
                                            ? 'bg-brand-primary text-white border-brand-primary'
                                            : 'bg-bg-card text-text-muted border-border-line hover:border-brand-primary/40'
                                    }`}
                                >
                                    {t === 'chat' ? 'Chat' : t === 'appointment' ? 'Cita' : 'General'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Urgencia */}
                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                            Urgencia
                        </label>
                        <div className="flex gap-2">
                            {(['normal', 'high'] as const).map(u => (
                                <button
                                    key={u}
                                    type="button"
                                    onClick={() => setReferral(f => ({ ...f, urgency: u }))}
                                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold font-sans border-2 transition-colors ${
                                        referral.urgency === u
                                            ? u === 'high'
                                                ? 'bg-state-error text-white border-state-error'
                                                : 'bg-brand-primary text-white border-brand-primary'
                                            : 'bg-bg-card text-text-muted border-border-line hover:border-brand-primary/40'
                                    }`}
                                >
                                    {u === 'normal' ? 'Normal' : 'Alta urgencia'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Motivo */}
                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">
                            Motivo <span className="text-state-error">*</span>
                        </label>
                        <textarea
                            rows={5}
                            maxLength={500}
                            placeholder="Describe brevemente el motivo de la derivación..."
                            value={referral.reason}
                            onChange={e => setReferral(f => ({ ...f, reason: e.target.value }))}
                            className="text-sm bg-bg-card rounded-xl px-4 py-3 outline-1 -outline-offset-1 outline-border-line text-text-main font-sans placeholder:text-text-muted focus:outline-brand-primary resize-none w-full"
                        />
                        <span className="text-xs text-text-muted font-sans text-right">
                            {referral.reason.length}/500
                        </span>
                    </div>

                </div>
            </SlideOver>
        </MainLayout>
    );
}

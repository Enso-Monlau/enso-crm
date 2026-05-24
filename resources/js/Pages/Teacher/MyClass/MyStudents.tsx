import { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import { SlideOver } from '@/Components/ui/SlideOver';
import { Button } from '@/Components/ui/Button';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { UsersTable, UserData } from '@/Components/modules/UsersTable';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Card } from '@/Components/ui/Card';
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

interface ReferralForm {
    student_id: string;
    studentName: string;
    type: 'chat' | 'appointment' | 'general';
    urgency: 'normal' | 'high';
    reason: string;
}

// ─── Componente ───────────────────────────────────────────────────────────────

const REFERRAL_EMPTY: ReferralForm = { student_id: '', studentName: '', type: 'general', urgency: 'normal', reason: '' };

export default function MyStudents({ students, pagination, filters }: Props) {
    const [search, setSearch]             = useState(filters.search ?? '');
    const [referral, setReferral]         = useState<ReferralForm>(REFERRAL_EMPTY);
    const [referralOpen, setReferralOpen] = useState(false);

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
                />

                <Card className="py-1 px-0">
                    <UsersTable
                        users={students}
                        role="teacher"
                        onReport={(id) => router.get(`/teacher/students/${id}/report`)}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={(page) => applyFilter({ page: String(page) })}
                    />
                </Card>
            </div>

            {/* ── SlideOver de derivación ── */}
            <SlideOver
                isOpen={referralOpen}
                onClose={() => setReferralOpen(false)}
                title="Derivar a Orientación"
                description={referral.studentName || 'Selecciona un alumno'}
                width="md"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setReferralOpen(false)}>Cancelar</Button>
                        <Button disabled={!referral.reason.trim()} onClick={submitReferral}>Enviar derivación</Button>
                    </>
                }
            >
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Tipo de contacto</label>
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

                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-bold text-text-muted uppercase tracking-wider font-sans">Urgencia</label>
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
                            className="text-sm bg-bg-card rounded-xl px-4 py-3 border border-border-line text-text-main font-sans placeholder:text-text-muted focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 resize-none w-full outline-none transition-colors"
                        />
                        <span className="text-xs text-text-muted font-sans text-right">{referral.reason.length}/500</span>
                    </div>
                </div>
            </SlideOver>
        </MainLayout>
    );
}

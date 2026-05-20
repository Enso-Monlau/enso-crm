import React, { useState } from 'react';
import { router, Head, Link } from '@inertiajs/react';
import { Users, BookOpen, ArrowRight } from 'lucide-react';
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
import { SelectInput } from '@/Components/shared/SelectInput';
import { Card } from '@/Components/ui/Card';
import { Badge } from '@/Components/ui/Badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/Components/ui/Table';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface GroupOption {
    value: string;
    label: string;
}

interface StudentData extends UserData {
    totalGames: number;
    completedGames: number;
    completionPct: number;
}

interface Props {
    students: StudentData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        group?: string;
        risk?: string;
    };
    availableGroups: GroupOption[];
}

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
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

export default function Students({ students, pagination, filters, availableGroups }: Props) {
    const [search, setSearch]         = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail]         = useState<StudentDetail | null>(null);
    const [view, setView]             = useState<PageView>('alumnos');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/cases/students', { ...filters, page: '1', ...params }, {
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

    const handleSaveCollections = (collectionIds: string[]) => {
        if (!detail) return;
        fetch(`/api/students/${detail.student.id}/collections`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(document.cookie.split('; ').find(r => r.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=') ?? ''),
            },
            body: JSON.stringify({ collectionIds }),
        });
    };

    const handleAddTracking = (notes: string) => {
        if (!detail) return;
        fetch(`/api/students/${detail.student.id}/tracking`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ?? '' },
            body: JSON.stringify({ notes }),
        }).then(() => handleViewStudent(detail.student.id));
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
            <Head title="Estudiantes" />

            <PageHeader
                title="Estudiantes"
                description="Seguimiento individual del alumnado"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar alumno..."
                        />
                    }
                    filters={
                        <>
                            <SelectInput
                                placeholder="Grupo"
                                value={filters.group ?? ''}
                                onChange={(e) => applyFilter({ group: e.target.value })}
                                options={availableGroups}
                                className="w-40"
                            />
                            <SelectInput
                                placeholder="Riesgo"
                                value={filters.risk ?? ''}
                                onChange={(e) => applyFilter({ risk: e.target.value })}
                                options={[
                                    { value: 'low',    label: 'Bajo'  },
                                    { value: 'medium', label: 'Medio' },
                                    { value: 'high',   label: 'Alto'  },
                                ]}
                                className="w-36"
                            />
                        </>
                    }
                    actions={viewToggle}
                />

                {view === 'alumnos' ? (
                    <Card className="py-1 px-0">
                        <UsersTable
                            users={students}
                            role="sop"
                            onView={handleViewStudent}
                            onReport={(id) => router.get(`/sop/students/${id}/report`)}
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
                                            <Link
                                                href={`/sop/students/${s.id}/report`}
                                                className="inline-flex items-center justify-center p-2 rounded-lg text-text-muted hover:text-brand-primary hover:bg-brand-surface transition-colors"
                                                title={`Ver informe de ${s.name}`}
                                            >
                                                <ArrowRight size={18} />
                                            </Link>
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
                    canAddTracking
                    canManageCollections
                    showTrackingTab={false}
                    onAddTracking={handleAddTracking}
                    onSaveCollections={handleSaveCollections}
                />
            )}
        </MainLayout>
    );
}

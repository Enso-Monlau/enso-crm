import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import { ClipboardList, BarChart2 } from 'lucide-react';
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
import { Button } from '@/Components/ui/Button';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    students: UserData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        group?: string;
        stage?: string;
        risk?: string;
    };
}

// ─── Tipos internos para el SlideOver ─────────────────────────────────────────

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Students({ students, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    // SlideOver state
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail] = useState<StudentDetail | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/students', { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
    };

    const handleSearchSubmit = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') applyFilter({ search });
    };

    const handleViewStudent = (id: string) => {
        fetch(`/api/students/${id}`)
            .then((res) => res.json())
            .then((data: StudentDetail) => {
                setDetail(data);
                setSlideOverOpen(true);
            });
    };

    const handleAddTracking = (notes: string) => {
        if (!detail) return;
        router.post(`/api/students/${detail.student.id}/tracking`, { notes }, {
            preserveState: true,
            onSuccess: () => {
                // Refrescar detalle
                handleViewStudent(detail.student.id);
            },
        });
    };

    const handleDeleteFile = (fileId: string) => {
        router.delete(`/api/files/${fileId}`, {
            preserveState: true,
            onSuccess: () => {
                if (detail) handleViewStudent(detail.student.id);
            },
        });
    };

    return (
        <MainLayout>
            <Head title="Students" />

            <PageHeader
                title="Estudiantes"
                description="Seguimiento individual del alumnado"
                actions={
                    <div className="flex gap-2">
                        {/* TODO: implementar vista SOP Tracking */}
                        <Button
                            variant="ghost"
                            icon={<ClipboardList size={16} />}
                            onClick={() => alert('TODO: SOP Tracking — pendiente de implementar')}
                        >
                            SOP Tracking
                        </Button>
                        {/* TODO: implementar vista Game Sessions */}
                        <Button
                            variant="ghost"
                            icon={<BarChart2 size={16} />}
                            onClick={() => alert('TODO: Game Sessions — pendiente de implementar')}
                        >
                            Game Sessions
                        </Button>
                    </div>
                }
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar studento..."
                        />
                    }
                    filters={
                        <>
                            <SelectInput
                                placeholder="Grupo"
                                value={filters.group ?? ''}
                                onChange={(e) => applyFilter({ group: e.target.value })}
                                options={[]}
                                className="w-36"
                            />
                            <SelectInput
                                placeholder="Etapa"
                                value={filters.stage ?? ''}
                                onChange={(e) => applyFilter({ stage: e.target.value })}
                                options={[
                                    { value: 'eso', label: 'ESO' },
                                    { value: 'fp',  label: 'FP'  },
                                ]}
                                className="w-36"
                            />
                            <SelectInput
                                placeholder="Riesgo"
                                value={filters.risk ?? ''}
                                onChange={(e) => applyFilter({ risk: e.target.value })}
                                options={[
                                    { value: 'low',    label: 'Bajo'   },
                                    { value: 'medium', label: 'Medio'  },
                                    { value: 'high',   label: 'Alto'   },
                                ]}
                                className="w-36"
                            />
                        </>
                    }
                />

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

            </div>

            {/* StudentSlideOver — SOP tiene canAddTracking */}
            {detail && (
                <StudentSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    student={detail.student}
                    trackingEntries={detail.trackingEntries}
                    files={detail.files}
                    familyRelations={detail.familyRelations}
                    canAddTracking={true}
                    onAddTracking={handleAddTracking}
                    onDeleteFile={handleDeleteFile}
                />
            )}
        </MainLayout>
    );
}
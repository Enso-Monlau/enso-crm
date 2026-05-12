import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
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

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface GroupOption {
    value: string;
    label: string;
}

interface Props {
    students: UserData[];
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

export default function Students({ students, pagination, filters, availableGroups }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail] = useState<StudentDetail | null>(null);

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

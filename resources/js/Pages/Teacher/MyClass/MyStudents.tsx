import React, { useState } from 'react';
import { router } from '@inertiajs/react';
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
import { Head } from '@inertiajs/react';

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
        intervention?: string;
    };
}

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function MyStudents({ students, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail] = useState<StudentDetail | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/students', { ...filters, ...params, page: '1' }, {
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

    return (
        <MainLayout>
            <Head title="My Students" />

            <PageHeader
                title="Mis studentos"
                description="studentado de tus grupos asignados"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar studento..."
                            variant="compact"
                        />
                    }
                    filters={
                        <SelectInput
                            placeholder="Intervención"
                            value={filters.intervention ?? ''}
                            onChange={(e) => applyFilter({ intervention: e.target.value })}
                            options={[
                                { value: 'up-to-date', label: 'Al día'    },
                                { value: 'pending',    label: 'Pendiente' },
                                { value: 'urgent',     label: 'Urgente'   },
                            ]}
                            className="w-40"
                        />
                    }
                />

                <div className="flex flex-col rounded-lg overflow-hidden border border-border-line">
                    <UsersTable
                        users={students}
                        role="teacher"
                        onView={handleViewStudent}
                        onEdit={(id) => router.get(`/teacher/students/${id}/edit`)}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={(page) => applyFilter({ page: String(page) })}
                    />
                </div>

            </div>

            {/* StudentSlideOver — Teacher NO puede añadir tracking */}
            {detail && (
                <StudentSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    student={detail.student}
                    trackingEntries={detail.trackingEntries}
                    files={detail.files}
                    familyRelations={detail.familyRelations}
                    canAddTracking={false}
                />
            )}
        </MainLayout>
    );
}
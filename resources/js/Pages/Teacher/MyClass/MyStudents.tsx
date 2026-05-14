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
import { Card } from '@/Components/ui/Card';

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    students: UserData[];
    pagination: PaginationMeta;
    filters: { search?: string };
}

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
}

export default function MyStudents({ students, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [detail, setDetail] = useState<StudentDetail | null>(null);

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
                        onView={handleViewStudent}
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
        </MainLayout>
    );
}

import { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { UsersTable, UserData } from '@/Components/modules/UsersTable';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Card } from '@/Components/ui/Card';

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
        groups?: string;
        risks?: string;
        mine?: string;
    };
    availableGroups: GroupOption[];
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function Students({ students, pagination, filters, availableGroups }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/cases/students', { ...filters, page: '1', ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const selectedGroups = filters.groups ? filters.groups.split(',').filter(Boolean) : [];
    const selectedRisks  = filters.risks  ? filters.risks.split(',').filter(Boolean)  : [];
    const hasFilters = !!(filters.search || filters.groups || filters.risks || filters.mine);

    const clearFilters = () => {
        setSearch('');
        router.get('/sop/cases/students', {}, { preserveState: false, replace: true });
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
                                placeholder="Todos los alumnos"
                                value={filters.mine ?? ''}
                                onChange={(e) => applyFilter({ mine: e.target.value })}
                                options={[
                                    { value: '',  label: 'Todos los alumnos' },
                                    { value: '1', label: 'Mis alumnos' },
                                ]}
                                className="w-44"
                            />
                            <MultiSelectInput
                                placeholder="Grupo"
                                value={selectedGroups}
                                onChange={(v) => applyFilter({ groups: v.join(',') })}
                                options={availableGroups}
                                className="w-44"
                            />
                            <MultiSelectInput
                                placeholder="Riesgo"
                                value={selectedRisks}
                                onChange={(v) => applyFilter({ risks: v.join(',') })}
                                options={[
                                    { value: 'low',    label: 'Bajo'  },
                                    { value: 'medium', label: 'Medio' },
                                    { value: 'high',   label: 'Alto'  },
                                ]}
                                className="w-36"
                            />
                        </>
                    }
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                />

                <Card className="py-1 px-0">
                    <UsersTable
                        users={students}
                        role="sop"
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
        </MainLayout>
    );
}

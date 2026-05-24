import { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { Card } from '@/Components/ui/Card';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string; climates?: string };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function MyClasses({ groups, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/classes', { ...filters, page: '1', ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const selectedClimates = filters.climates ? filters.climates.split(',').filter(Boolean) : [];
    const hasFilters       = !!(filters.search || filters.climates);
    const clearFilters     = () => { setSearch(''); router.get('/teacher/classes', {}, { preserveState: false, replace: true }); };

    const handleViewGroup = (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        router.get(`/teacher/classes/${numericId}`);
    };

    return (
        <MainLayout>
            <Head title="Mis clases" />

            <PageHeader
                title="Mis clases"
                description="Grupos asignados a ti como responsable"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar clase..."
                            variant="compact"
                        />
                    }
                    filters={
                        <MultiSelectInput
                            placeholder="Clima"
                            value={selectedClimates}
                            onChange={(v) => applyFilter({ climates: v.join(',') })}
                            options={[
                                { value: 'sunny',  label: 'Soleado' },
                                { value: 'cloudy', label: 'Nublado' },
                            ]}
                            className="w-36"
                        />
                    }
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                />

                <Card className="py-1 px-0">
                    <GroupsTable
                        groups={groups}
                        role="edu"
                        onView={handleViewGroup}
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

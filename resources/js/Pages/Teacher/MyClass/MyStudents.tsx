import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import MainLayout from '../../../Layouts/MainLayout';
import { PageHeader } from '../../../Components/shared/PageHeader';
import { TableToolbar } from '../../../Components/shared/TableToolbar';
import { UsersTable, UserData } from '../../../Components/modules/UsersTable';
import { Pagination } from '../../../Components/shared/Pagination';
import { SearchBar } from '../../../Components/shared/SearchBar';
import { SelectInput } from '../../../Components/shared/SelectInput';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    groups: UserData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        intervention?: string;
    };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Students({ groups, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/students', { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') applyFilter({ search });
    };

    return (
        <MainLayout>
            <PageHeader
                title="Mis grupos"
                description="Visión general de los grupos asignados"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar grupo..."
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

                <div className="flex flex-col rounded-lg overflow-hidden outline outline-border-line">
                    <UsersTable
                        users={groups}
                        role="teacher"
                        onView={(id) => router.get(`/teacher/students/${id}`)}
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
        </MainLayout>
    );
}
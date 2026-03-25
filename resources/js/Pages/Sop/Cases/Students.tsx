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
    students: UserData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        group?: string;
        stage?: string;
        risk?: string;
    };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Students({ students, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/students', { ...filters, ...params, page: '1' }, {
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
                title="Alumnado"
                description="Seguimiento y orientación de todos los alumnos"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar alumno..."
                        />
                    }
                    filters={
                        <>
                            <SelectInput
                                placeholder="Grupo"
                                value={filters.group ?? ''}
                                onChange={(e) => applyFilter({ group: e.target.value })}
                                options={[
                                    { value: '1eso-a', label: '1r ESO A' },
                                    { value: '1eso-b', label: '1r ESO B' },
                                    { value: '2eso-a', label: '2n ESO A' },
                                    // TODO: cargar grupos dinámicamente desde el back
                                ]}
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
                                className="w-32"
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
                                className="w-32"
                            />
                        </>
                    }
                />

                <div className="flex flex-col rounded-lg overflow-hidden outline outline-border-line">
                    <UsersTable
                        users={students}
                        role="sop"
                        onView={(id)   => router.get(`/sop/students/${id}`)}
                        onEdit={(id)   => router.get(`/sop/students/${id}/edit`)}
                        onReport={(id) => router.get(`/sop/students/${id}/report`)}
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
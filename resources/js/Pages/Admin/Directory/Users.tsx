import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import MainLayout from '../../../Layouts/MainLayout';
import { PageHeader } from '../../../Components/shared/PageHeader';
import { TableToolbar } from '../../../Components/shared/TableToolbar';
import { UsersTable, UserData } from '../../../Components/modules/UsersTable';
import { Pagination } from '../../../Components/shared/Pagination';
import { SearchBar } from '../../../Components/shared/SearchBar';
import { SelectInput } from '../../../Components/shared/SelectInput';
import { Button } from '../../../Components/ui/Button';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    users: UserData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        role?: string;
        status?: string;
    };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Users({ users, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/admin/users', { ...filters, ...params, page: '1' }, {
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

    return (
        <MainLayout>
            <PageHeader
                title="Usuarios"
                description="Gestión de todos los usuarios del sistema"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar por nombre, email..."
                        />
                    }
                    filters={
                        <>
                            <SelectInput
                                placeholder="Rol"
                                value={filters.role ?? ''}
                                onChange={(e) => applyFilter({ role: e.target.value })}
                                options={[
                                    { value: 'admin', label: 'Admin'  },
                                    { value: 'sop',   label: 'SOP'    },
                                    { value: 'tutor', label: 'Tutor'  },
                                    { value: 'alumn', label: 'Alumno' },
                                ]}
                                className="w-36"
                            />
                            <SelectInput
                                placeholder="Estado"
                                value={filters.status ?? ''}
                                onChange={(e) => applyFilter({ status: e.target.value })}
                                options={[
                                    { value: 'active',   label: 'Activo'   },
                                    { value: 'inactive', label: 'Inactivo' },
                                ]}
                                className="w-36"
                            />
                        </>
                    }
                    actions={
                        <Button
                            icon={<UserPlus size={16} />}
                            iconPosition="left"
                            onClick={() => router.get('/admin/users/create')}
                        >
                            Nuevo usuario
                        </Button>
                    }
                />

                <div className="flex flex-col rounded-lg overflow-hidden outline outline-border-line">
                    <UsersTable
                        users={users}
                        role="admin"
                        onEdit={(id) => router.get(`/admin/users/${id}/edit`)}
                        onDelete={(id) => router.delete(`/admin/users/${id}`)}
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
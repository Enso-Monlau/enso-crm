import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { GroupSlideOver, GroupSlideOverData } from '@/Components/modules/GroupsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface RoleOption {
    value: string;
    label: string;
}

interface TutorOption {
    value: string;
    label: string;
}

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        stage?: string;
    };
    // Props para el SlideOver (cargados via Inertia shared o async)
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Groups({ groups, pagination, filters, availableRoles, availableTutors }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    // SlideOver state
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get('/admin/groups', { ...filters, ...params, page: '1' }, {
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

    const handleEditGroup = (id: string) => {
        // Fetch grupo completo para el SlideOver
        fetch(`/api/groups/${id}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
    };

    const handleSaveGroup = (data: GroupSlideOverData) => {
        router.put(`/admin/groups/${data.id}`, data as any, {
            preserveState: true,
            onSuccess: () => setSlideOverOpen(false),
        });
    };

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    return (
        <MainLayout>
            <Head title="Groups" />
            
            <PageHeader
                title="Grupos"
                description="Gestión de todos los grupos del sistema"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar grupo..."
                        />
                    }
                    filters={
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
                    }
                    actions={
                        <Button
                            icon={<Plus size={16} />}
                            iconPosition="left"
                            onClick={() => router.get('/admin/groups/create')}
                        >
                            Nuevo grupo
                        </Button>
                    }
                />

                <div className="flex flex-col rounded-lg overflow-hidden border border-border-line">
                    <GroupsTable
                        groups={groups}
                        role="admin"
                        onEdit={handleEditGroup}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={(page) => applyFilter({ page: String(page) })}
                    />
                </div>

            </div>

            {/* SlideOver de edición */}
            {selectedGroup && (
                <GroupSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    group={selectedGroup}
                    availableRoles={availableRoles}
                    availableTutors={availableTutors}
                    loadUsers={loadUsers}
                    onSave={handleSaveGroup}
                />
            )}
        </MainLayout>
    );
}
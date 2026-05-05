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

interface RoleOption   { value: string; label: string; }
interface TutorOption  { value: string; label: string; }

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string; stage?: string; };
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Groups({ groups, pagination, filters, availableRoles, availableTutors }: Props) {
    const [search, setSearch]           = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    // Solo grupos de Enso (source = 'local'). Los de AD son de solo lectura y se gestionan aparte.
    const ensoGroups = groups.filter((g) => g.source !== 'ad');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/admin/groups', { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleEditGroup = (id: string) => {
        // Extrae el ID numérico real ("enso-42" → "42")
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        fetch(`/api/groups/${numericId}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
    };

    const handleDeleteGroup = (id: string) => {
        if (!confirm('¿Seguro que quieres eliminar este grupo?')) return;
        router.delete(`/admin/groups/${id}`, { preserveScroll: true });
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
            <Head title="Grupos" />

            <PageHeader
                title="Grupos"
                description={`${ensoGroups.length} grupo${ensoGroups.length !== 1 ? 's' : ''} Enso`}
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') applyFilter({ search }); }}
                            placeholder="Buscar grupo..."
                        />
                    }
                    filters={
                        <SelectInput
                            placeholder="Etapa"
                            value={filters.stage ?? ''}
                            onChange={(e) => applyFilter({ stage: e.target.value })}
                            options={[
                                { value: 'eso',   label: 'ESO'   },
                                { value: 'fp',    label: 'FP'    },
                                { value: 'brand', label: 'Brand' },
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
                        groups={ensoGroups}
                        role="admin"
                        onEdit={handleEditGroup}
                        onDelete={handleDeleteGroup}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={(page) => applyFilter({ page: String(page) })}
                    />
                </div>

            </div>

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

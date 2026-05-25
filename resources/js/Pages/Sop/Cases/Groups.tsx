import { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import { toast } from '@/lib/toast';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { GroupSlideOver, GroupSlideOverData } from '@/Components/modules/GroupsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Card } from '@/Components/ui/Card';
import { Button } from '@/Components/ui/Button';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { Plus } from 'lucide-react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PaginationMeta { currentPage: number; totalItems: number; pageSize: number; }

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string; mine?: string; climates?: string };
    availableRoles: { value: string; label: string }[];
    availableTeachers: { value: string; label: string }[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Groups({ groups, pagination, filters, availableRoles, availableTeachers }: Props) {
    const [search, setSearch]               = useState(filters.search ?? '');
    const [editOpen, setEditOpen]           = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    const applyFilter = (params: Record<string, string>) =>
        router.get('/sop/cases/groups', { ...filters, page: '1', ...params }, { preserveState: true, replace: true });

    const selectedClimates = filters.climates ? filters.climates.split(',').filter(Boolean) : [];
    const hasFilters       = !!(filters.search || filters.mine || filters.climates);
    const clearFilters     = () => { setSearch(''); router.get('/sop/cases/groups', {}, { preserveState: false, replace: true }); };

    const handleViewGroup = (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        router.get(`/sop/cases/groups/${numericId}`);
    };

    const handleEditGroup = (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        fetch(`/api/groups/${numericId}`)
            .then(r => r.json())
            .then((data: GroupSlideOverData) => { setSelectedGroup(data); setEditOpen(true); });
    };

    const handleSave = (data: GroupSlideOverData) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = {
            name:          data.name,
            type:          data.type ?? null,
            teacherIds:    data.teacherIds,
            adGroupIds:    data.adGroupIds,
            members:       data.members,
            collectionIds: data.collectionIds,
        };
        const numericId = data.id.startsWith('enso-') ? data.id.slice(5) : data.id;
        router.put(`/sop/cases/groups/${numericId}`, payload, {
            preserveScroll: true,
            onSuccess: () => { setEditOpen(false); toast.success('Grupo actualizado'); },
        });
    };

    const handleDeleteGroup = (id: string) => {
        toast.confirmDelete('¿Eliminar este grupo?', () => {
            const numericId = id.startsWith('enso-') ? id.slice(5) : id;
            router.delete(`/sop/cases/groups/${numericId}`, {
                preserveScroll: true,
                onSuccess: () => { setEditOpen(false); toast.success('Grupo eliminado'); },
            });
        });
    };

    const loadUsers    = async (q: string): Promise<AsyncOption[]> => (await fetch(`/api/users/search?q=${encodeURIComponent(q)}&role=student`)).json();
    const loadAdGroups = async (q: string): Promise<AsyncOption[]> => (await fetch(`/api/ad-groups/search?q=${encodeURIComponent(q)}`)).json();

    return (
        <MainLayout>
            <Head title="Grupos" />

            <PageHeader title="Grupos" description="Gestión de grupos de alumnos" />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar value={search} onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar grupo..." variant="compact" />
                    }
                    filters={<>
                        <SelectInput
                            placeholder="Todos los grupos"
                            value={filters.mine ?? ''}
                            onChange={(e) => applyFilter({ mine: e.target.value })}
                            options={[
                                { value: '',  label: 'Todos los grupos' },
                                { value: '1', label: 'Mis grupos' },
                            ]}
                            className="w-44"
                        />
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
                    </>}
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                    actions={
                        <Button variant="primary" icon={<Plus size={16} />} iconPosition="left"
                            onClick={() => router.get('/sop/cases/groups/create')}>
                            Nuevo grupo
                        </Button>
                    }
                />

                <Card className="py-1 px-0">
                    <GroupsTable
                        groups={groups}
                        role="sop"
                        onView={handleViewGroup}
                        onEdit={handleEditGroup}
                    />
                    <Pagination currentPage={pagination.currentPage} totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize} onPageChange={p => applyFilter({ page: String(p) })} />
                </Card>
            </div>

            {selectedGroup && (
                <GroupSlideOver
                    isOpen={editOpen}
                    onClose={() => setEditOpen(false)}
                    group={selectedGroup}
                    availableRoles={availableRoles}
                    availableTeachers={availableTeachers}
                    loadUsers={loadUsers}
                    loadAdGroups={loadAdGroups}
                    onSave={handleSave}
                    onDelete={handleDeleteGroup}
                    canRemoveAllTeachers={false}
                    canManageCollections
                />
            )}
        </MainLayout>
    );
}

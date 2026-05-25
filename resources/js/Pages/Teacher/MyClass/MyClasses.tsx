import { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { GroupSlideOver, GroupSlideOverData } from '@/Components/modules/GroupsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { Card } from '@/Components/ui/Card';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { Users } from 'lucide-react';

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
    const [editingGroup, setEditingGroup] = useState<GroupSlideOverData | null>(null);
    const [slideOverOpen, setSlideOverOpen] = useState(false);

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

    const handleEditGroup = async (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        const res = await fetch(`/api/groups/${numericId}`);
        const data: GroupSlideOverData = await res.json();
        setEditingGroup(data);
        setSlideOverOpen(true);
    };

    const handleSaveGroup = (data: GroupSlideOverData) => {
        const numericId = data.id.startsWith('enso-') ? data.id.slice(5) : data.id;
        router.put(`/teacher/classes/${numericId}`, {
            members: data.members.map((m) => ({ id: m.id })),
        }, { preserveScroll: true });
    };

    const loadUsers = async (q: string): Promise<AsyncOption[]> =>
        (await fetch(`/api/users/search?q=${encodeURIComponent(q)}&role=student`)).json();

    const hasNoGroupsAtAll = pagination.totalItems === 0 && !hasFilters;

    return (
        <MainLayout>
            <Head title="Mis clases" />

            <PageHeader
                title="Mis clases"
                description="Grupos asignados a ti como responsable"
            />

            {hasNoGroupsAtAll ? (
                <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
                    <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-bg-app text-text-muted">
                        <Users size={32} />
                    </div>
                    <div className="flex flex-col gap-1">
                        <p className="text-base font-semibold text-text-main font-sans">Sin clases asignadas</p>
                        <p className="text-sm text-text-muted font-sans">
                            Todavía no tienes ningún grupo asignado como responsable.<br />
                            Contacta con tu coordinador para que te asignen una clase.
                        </p>
                    </div>
                </div>
            ) : (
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
                            onEdit={handleEditGroup}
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
            )}

            {editingGroup && (
                <GroupSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    group={editingGroup}
                    availableRoles={[]}
                    availableTeachers={[]}
                    loadUsers={loadUsers}
                    loadAdGroups={async () => []}
                    onSave={handleSaveGroup}
                    currentUserRole="teacher"
                    canManageCollections={false}
                />
            )}
        </MainLayout>
    );
}

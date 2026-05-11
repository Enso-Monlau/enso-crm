import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { GroupSlideOver, GroupSlideOverData } from '@/Components/modules/GroupsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Card } from '@/Components/ui/Card';
import { Button } from '@/Components/ui/Button';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { Plus } from 'lucide-react';

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string };
    availableRoles: { value: string; label: string }[];
    availableTutors: { value: string; label: string }[];
}

const EMPTY_GROUP: GroupSlideOverData = {
    id:         '',
    name:       '',
    tutorIds:   [],
    tutors:     [],
    members:    [],
    adGroupIds: [],
    adGroups:   [],
    roleId:     '',
    roleName:   '',
    source:     'local',
};

export default function Groups({ groups, pagination, filters, availableRoles, availableTutors }: Props) {
    const [search, setSearch]             = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get('/sop/cases/groups', { ...filters, page: '1', ...params }, { preserveState: true, replace: true });
    };

    const handleViewGroup = (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        fetch(`/api/groups/${numericId}`)
            .then(r => r.json())
            .then((data: GroupSlideOverData) => { setSelectedGroup(data); setSlideOverOpen(true); });
    };

    const handleNewGroup = () => {
        setSelectedGroup({ ...EMPTY_GROUP });
        setSlideOverOpen(true);
    };

    const handleSave = (data: GroupSlideOverData) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = {
            name:       data.name,
            roleId:     data.roleId || null,
            tutorIds:   data.tutorIds,
            adGroupIds: data.adGroupIds,
            members:    data.members,
        };

        if (!data.id) {
            router.post('/sop/cases/groups', payload, { preserveScroll: true });
        } else {
            const numericId = data.id.startsWith('enso-') ? data.id.slice(5) : data.id;
            router.put(`/sop/cases/groups/${numericId}`, payload, { preserveScroll: true });
        }
    };

    const handleDelete = (id: string) => {
        if (!confirm('¿Eliminar este grupo?')) return;
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        router.delete(`/sop/cases/groups/${numericId}`);
    };

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    const loadAdGroups = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/ad-groups/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    return (
        <MainLayout>
            <Head title="Grupos" />

            <PageHeader
                title="Grupos"
                description="Gestión de grupos de alumnos"
                action={
                    <Button variant="primary" icon={<Plus size={16} />} onClick={handleNewGroup}>
                        Nuevo grupo
                    </Button>
                }
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar grupo..."
                            variant="compact"
                        />
                    }
                />

                <Card className="py-1 px-0">
                    <GroupsTable
                        groups={groups}
                        role="sop"
                        onView={handleViewGroup}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={page => applyFilter({ page: String(page) })}
                    />
                </Card>
            </div>

            {selectedGroup && (
                <GroupSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    group={selectedGroup}
                    availableRoles={availableRoles}
                    availableTutors={availableTutors}
                    loadUsers={loadUsers}
                    loadAdGroups={loadAdGroups}
                    onSave={handleSave}
                />
            )}
        </MainLayout>
    );
}

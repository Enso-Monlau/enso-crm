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
import { AsyncOption } from '@/Components/shared/AsyncSelect';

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

export default function MyClasses({ groups, pagination, filters, availableRoles, availableTutors }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/my-class/classes', { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleViewGroup = (id: string) => {
        const numericId = id.startsWith('enso-') ? id.slice(5) : id;
        fetch(`/api/groups/${numericId}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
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

            {selectedGroup && (
                <GroupSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    group={selectedGroup}
                    availableRoles={availableRoles}
                    availableTutors={availableTutors}
                    loadUsers={loadUsers}
                    loadAdGroups={loadAdGroups}
                    readOnly
                />
            )}
        </MainLayout>
    );
}

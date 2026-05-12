import React, { useState } from 'react';
import { router, Head } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { GroupsTable, GroupData } from '@/Components/modules/GroupsTable';
import { GroupSlideOver, GroupSlideOverData } from '@/Components/modules/GroupsSlideOver';
import {
    StudentSlideOver,
    StudentSlideOverData,
    TrackingEntry,
    StudentFile,
    FamilyRelation,
} from '@/Components/modules/StudentsSlideOver';
import { Pagination } from '@/Components/shared/Pagination';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Card } from '@/Components/ui/Card';
import { Button } from '@/Components/ui/Button';
import { AsyncOption } from '@/Components/shared/AsyncSelect';
import { Plus } from 'lucide-react';

interface PaginationMeta { currentPage: number; totalItems: number; pageSize: number; }

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string };
    availableRoles: { value: string; label: string }[];
    availableTutors: { value: string; label: string }[];
}

interface StudentDetail {
    student: StudentSlideOverData;
    trackingEntries: TrackingEntry[];
    files: StudentFile[];
    familyRelations: FamilyRelation[];
}

function makeEmptyGroup(availableRoles: { value: string; label: string }[]): GroupSlideOverData {
    const studentRole = availableRoles.find(r =>
        r.label.toLowerCase() === 'student' || r.label.toLowerCase() === 'alumno'
    );
    return {
        id: '', name: '', tutorIds: [], tutors: [], members: [], adGroupIds: [], adGroups: [],
        roleId: studentRole?.value ?? '', roleName: studentRole?.label ?? '', source: 'local',
    };
}

export default function Groups({ groups, pagination, filters, availableRoles, availableTutors }: Props) {
    const [search, setSearch]               = useState(filters.search ?? '');
    const [groupOpen, setGroupOpen]         = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);
    const [studentOpen, setStudentOpen]     = useState(false);
    const [studentDetail, setStudentDetail] = useState<StudentDetail | null>(null);

    const applyFilter = (params: Record<string, string>) =>
        router.get('/sop/cases/groups', { ...filters, page: '1', ...params }, { preserveState: true, replace: true });

    const handleViewGroup = (id: string) => {
        const nid = id.startsWith('enso-') ? id.slice(5) : id;
        fetch(`/api/groups/${nid}`)
            .then(r => r.json())
            .then((data: GroupSlideOverData) => { setSelectedGroup(data); setGroupOpen(true); });
    };

    const handleNewGroup = () => {
        setSelectedGroup(makeEmptyGroup(availableRoles));
        setGroupOpen(true);
    };

    const handleViewMember = (userId: string) => {
        fetch(`/api/students/${userId}`)
            .then(r => r.json())
            .then((data: StudentDetail) => { setStudentDetail(data); setStudentOpen(true); });
    };

    const handleSaveCollectionsForMember = (collectionIds: string[]) => {
        if (!studentDetail) return;
        fetch(`/api/students/${studentDetail.student.id}/collections`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(document.cookie.split('; ').find(r => r.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=') ?? ''),
            },
            body: JSON.stringify({ collectionIds }),
        });
    };

    const handleAddTracking = (notes: string) => {
        if (!studentDetail) return;
        fetch(`/api/students/${studentDetail.student.id}/tracking`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(document.cookie.split('; ').find(r => r.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=') ?? '') },
            body: JSON.stringify({ notes }),
        }).then(() => handleViewMember(studentDetail.student.id));
    };

    const handleSave = (data: GroupSlideOverData) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = {
            name:          data.name,
            roleId:        data.roleId || null,
            tutorIds:      data.tutorIds,
            adGroupIds:    data.adGroupIds,
            members:       data.members,
            collectionIds: data.collectionIds,  // undefined si no se abrió la pestaña
        };

        if (!data.id) {
            router.post('/sop/cases/groups', payload, { preserveScroll: true });
        } else {
            const nid = data.id.startsWith('enso-') ? data.id.slice(5) : data.id;
            router.put(`/sop/cases/groups/${nid}`, payload, { preserveScroll: true });
        }
    };

    const loadUsers    = async (q: string): Promise<AsyncOption[]> => (await fetch(`/api/users/search?q=${encodeURIComponent(q)}`)).json();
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
                    actions={
                        <Button variant="primary" icon={<Plus size={16} />} iconPosition="left" onClick={handleNewGroup}>
                            Nuevo grupo
                        </Button>
                    }
                />

                <Card className="py-1 px-0">
                    <GroupsTable groups={groups} role="sop" onView={handleViewGroup} />
                    <Pagination currentPage={pagination.currentPage} totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize} onPageChange={p => applyFilter({ page: String(p) })} />
                </Card>
            </div>

            {selectedGroup && (
                <GroupSlideOver isOpen={groupOpen} onClose={() => setGroupOpen(false)}
                    group={selectedGroup} availableRoles={availableRoles} availableTutors={availableTutors}
                    loadUsers={loadUsers} loadAdGroups={loadAdGroups}
                    onSave={handleSave} onViewMember={handleViewMember}
                    canRemoveAllTutors={false} />
            )}

            {studentDetail && (
                <StudentSlideOver isOpen={studentOpen} onClose={() => setStudentOpen(false)}
                    student={studentDetail.student} trackingEntries={studentDetail.trackingEntries}
                    files={studentDetail.files} familyRelations={studentDetail.familyRelations}
                    canAddTracking canManageCollections
                    onAddTracking={handleAddTracking}
                    onSaveCollections={handleSaveCollectionsForMember} />
            )}
        </MainLayout>
    );
}

import { useState } from "react";
import { router, Head } from "@inertiajs/react";
import { Plus } from "lucide-react";
import MainLayout from "@/Layouts/MainLayout";
import { PageHeader } from "@/Components/shared/PageHeader";
import { TableToolbar } from "@/Components/shared/TableToolbar";
import { GroupsTable, GroupData } from "@/Components/modules/GroupsTable";
import { GroupSlideOver, GroupSlideOverData } from "@/Components/modules/GroupsSlideOver";
import { Pagination } from "@/Components/shared/Pagination";
import { SearchBar } from "@/Components/shared/SearchBar";
import { MultiSelectInput } from "@/Components/shared/MultiSelectInput";
import { Button } from "@/Components/ui/Button";
import { AsyncOption } from "@/Components/shared/AsyncSelect";
import { Card } from "@/Components/ui/Card";
import { toast } from "@/lib/toast";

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
interface TeacherOption {
    value: string;
    label: string;
}

interface Props {
    groups: GroupData[];
    pagination: PaginationMeta;
    filters: { search?: string };
    availableRoles: RoleOption[];
    availableTeachers: TeacherOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Groups({
    groups,
    pagination,
    filters,
    availableRoles,
    availableTeachers,
}: Props) {
    const [search, setSearch]           = useState(filters.search ?? "");
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<GroupSlideOverData | null>(null);

    const ensoGroups = groups.filter((g) => g.source !== "ad");

    const applyFilter = (params: Record<string, string>) => {
        router.get("/admin/groups", { ...filters, page: "1", ...params }, { preserveState: true, replace: true });
    };

    const hasFilters     = !!filters.search;
    const clearFilters   = () => { setSearch(''); router.get('/admin/groups', {}, { preserveState: false, replace: true }); };

    const handleEditGroup = (id: string) => {
        const numericId = id.startsWith("enso-") ? id.slice(5) : id;
        fetch(`/api/groups/${numericId}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
    };

    const handleDeleteGroup = (id: string) => {
        toast.confirmDelete('¿Eliminar este grupo?', () => {
            router.delete(`/admin/groups/${id}`, {
                preserveScroll: true,
                onSuccess: () => { setSlideOverOpen(false); toast.success('Grupo eliminado'); },
            });
        });
    };

    const handleSaveGroup = (data: GroupSlideOverData) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = {
            name:       data.name,
            type:       data.type ?? null,
            roleId:     data.roleId || null,
            teacherIds: data.teacherIds,
            adGroupIds: data.adGroupIds,
            members:    data.members,
        };
        router.put(`/admin/groups/${data.id}`, payload, {
            preserveState: true,
            onSuccess: () => { setSlideOverOpen(false); toast.success('Grupo actualizado'); },
        });
    };

    const loadUsers    = async (query: string): Promise<AsyncOption[]> =>
        (await fetch(`/api/users/search?q=${encodeURIComponent(query)}&role=student`)).json();
    const loadAdGroups = async (query: string): Promise<AsyncOption[]> =>
        (await fetch(`/api/ad-groups/search?q=${encodeURIComponent(query)}`)).json();

    return (
        <MainLayout>
            <Head title="Grupos" />

            <PageHeader
                title="Grupos"
                description={`${ensoGroups.length} grupo${ensoGroups.length !== 1 ? "s" : ""} Enso`}
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") applyFilter({ search }); }}
                            placeholder="Buscar grupo..."
                        />
                    }

                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                    actions={
                        <Button icon={<Plus size={16} />} iconPosition="left" onClick={() => router.get("/admin/groups/create")}>
                            Nuevo grupo
                        </Button>
                    }
                />

                <Card className="py-1 px-0">
                    <GroupsTable
                        groups={ensoGroups}
                        role="admin"
                        onEdit={handleEditGroup}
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
                    availableTeachers={availableTeachers}
                    loadUsers={loadUsers}
                    loadAdGroups={loadAdGroups}
                    onSave={handleSaveGroup}
                    onDelete={handleDeleteGroup}
                    canManageCollections={false}
                />
            )}
        </MainLayout>
    );
}

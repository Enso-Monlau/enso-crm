import React, { useState } from "react";
import { router, Head } from "@inertiajs/react";
import MainLayout from "@/Layouts/MainLayout";
import { PageHeader } from "@/Components/shared/PageHeader";
import { TableToolbar } from "@/Components/shared/TableToolbar";
import { GroupsTable, GroupData } from "@/Components/modules/GroupsTable";
import {
    GroupSlideOver,
    GroupSlideOverData,
} from "@/Components/modules/GroupsSlideOver";
import { Pagination } from "@/Components/shared/Pagination";
import { SearchBar } from "@/Components/shared/SearchBar";
import { SelectInput } from "@/Components/shared/SelectInput";
import { AsyncOption } from "@/Components/shared/AsyncSelect";
import { Card } from "@/Components/ui/Card";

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
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Groups({
    groups,
    pagination,
    filters,
    availableRoles,
    availableTutors,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? "");

    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] =
        useState<GroupSlideOverData | null>(null);

    const applyFilter = (params: Record<string, string>) => {
        router.get(
            "/sop/groups",
            { ...filters, ...params, page: "1" },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
    };

    const handleSearchSubmit = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") applyFilter({ search });
    };

    const handleViewGroup = (id: string) => {
        fetch(`/api/groups/${id}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
    };

    const handleSaveGroup = (data: GroupSlideOverData) => {
        router.put(`/sop/groups/${data.id}`, data as any, {
            preserveState: true,
            onSuccess: () => setSlideOverOpen(false),
        });
    };

    const loadUsers = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(
            `/api/users/search?q=${encodeURIComponent(query)}`,
        );
        return res.json();
    };

    const loadAdGroups = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(
            `/api/ad-groups/search?q=${encodeURIComponent(query)}`,
        );
        return res.json();
    };

    return (
        <MainLayout>
            <Head title="Groups" />

            <PageHeader
                title="Grupos"
                description="Seguimiento de grupos y su dinámica de aula"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar grupo..."
                            variant="compact"
                        />
                    }
                    filters={
                        <SelectInput
                            placeholder="Etapa"
                            value={filters.stage ?? ""}
                            onChange={(e) =>
                                applyFilter({ stage: e.target.value })
                            }
                            options={[
                                { value: "eso", label: "ESO" },
                                { value: "fp", label: "FP" },
                            ]}
                            className="w-36"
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
                        onPageChange={(page) =>
                            applyFilter({ page: String(page) })
                        }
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
                    onSave={handleSaveGroup}
                />
            )}
        </MainLayout>
    );
}

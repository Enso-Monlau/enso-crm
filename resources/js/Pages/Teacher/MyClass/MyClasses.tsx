import React, { useState } from "react";
import { router } from "@inertiajs/react";
import MainLayout from "@/Layouts/MainLayout";
import { PageHeader } from "@/Components/shared/PageHeader";
import { TableToolbar } from "@/Components/shared/TableToolbar";
import { GroupsTable, GroupData } from "@/Components/modules/GroupsTable";
import {
    GroupSlideOver,
    GroupSlideOverData,
} from "@/Components/modules/GroupsSlideOver";
import { SearchBar } from "@/Components/shared/SearchBar";
import { AsyncOption } from "@/Components/shared/AsyncSelect";
import { Head } from "@inertiajs/react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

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
    filters: {
        search?: string;
    };
    availableRoles: RoleOption[];
    availableTutors: TutorOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function MyClasses({
    groups,
    filters,
    availableRoles,
    availableTutors,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? "");

    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] =
        useState<GroupSlideOverData | null>(null);

    const filtered = groups.filter((g) =>
        g.name.toLowerCase().includes(search.toLowerCase()),
    );

    const handleViewGroup = (id: string) => {
        fetch(`/api/groups/${id}`)
            .then((res) => res.json())
            .then((data: GroupSlideOverData) => {
                setSelectedGroup(data);
                setSlideOverOpen(true);
            });
    };

    const handleSaveGroup = (data: GroupSlideOverData) => {
        router.put(`/teacher/classes/${data.id}`, data as any, {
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
            <Head title="My Classes" />

            <PageHeader
                title="Mis clases"
                description="Grupos asignados a ti como profesor"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar clase..."
                            variant="compact"
                        />
                    }
                />

                <div className="rounded-lg overflow-hidden border border-border-line">
                    <GroupsTable
                        groups={filtered}
                        role="edu"
                        onView={handleViewGroup}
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
                    loadAdGroups={loadAdGroups}
                    onSave={handleSaveGroup}
                />
            )}
        </MainLayout>
    );
}

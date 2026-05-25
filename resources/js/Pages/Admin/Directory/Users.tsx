import React, { useState } from "react";
import { router } from "@inertiajs/react";
import { UserPlus } from "lucide-react";
import MainLayout from "@/Layouts/MainLayout";
import { PageHeader } from "@/Components/shared/PageHeader";
import { TableToolbar } from "@/Components/shared/TableToolbar";
import { UsersTable, UserData } from "@/Components/modules/UsersTable";
import {
    UserSlideOver,
    UserSlideOverData,
} from "@/Components/modules/UsersSlideOver";
import { Pagination } from "@/Components/shared/Pagination";
import { SearchBar } from "@/Components/shared/SearchBar";
import { MultiSelectInput } from "@/Components/shared/MultiSelectInput";
import { Button } from "@/Components/ui/Button";
import { AsyncOption } from "@/Components/shared/AsyncSelect";
import { Head } from "@inertiajs/react";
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

interface Props {
    users: UserData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        roles?: string;
        statuses?: string;
    };
    availableRoles: RoleOption[];
    availableRelationTypes: RoleOption[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Users({
    users,
    pagination,
    filters,
    availableRoles,
    availableRelationTypes,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? "");

    // SlideOver state
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<UserSlideOverData | null>(
        null,
    );

    // roles filter: comma-separated string → array
    const selectedRoles = filters.roles
        ? filters.roles.split(',').filter(Boolean)
        : [];

    const applyFilter = (params: Record<string, string>) => {
        router.get(
            "/admin/users",
            { ...filters, page: "1", ...params },
            { preserveState: true, replace: true },
        );
    };

    const selectedStatuses = filters.statuses ? filters.statuses.split(',').filter(Boolean) : [];
    const hasFilters = !!(filters.search || filters.roles || filters.statuses);

    const clearFilters = () => {
        setSearch("");
        router.get("/admin/users", {}, { preserveState: false, replace: true });
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
    };

    const handleSearchSubmit = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") applyFilter({ search });
    };

    const handleRolesChange = (values: string[]) => {
        applyFilter({ roles: values.join(',') });
    };

    const handleEditUser = (id: string) => {
        fetch(`/api/users/${id}`)
            .then((res) => res.json())
            .then((data: UserSlideOverData) => {
                setSelectedUser(data);
                setSlideOverOpen(true);
            });
    };

    const handleSaveUser = (data: UserSlideOverData) => {
        router.put(`/admin/users/${data.id}`, data as any, {
            preserveState: true,
            onSuccess: () => { setSlideOverOpen(false); toast.success('Usuario actualizado'); },
        });
    };

    const handleDeleteUser = (id: string) => {
        toast.confirmDelete('¿Eliminar este usuario?', () => {
            router.delete(`/admin/users/${id}`, {
                preserveScroll: true,
                onSuccess: () => { setSlideOverOpen(false); toast.success('Usuario eliminado'); },
            });
        });
    };

    const handleResendInvitation = async (id: string): Promise<void> => {
        const res = await fetch(`/api/users/${id}/resend-invitation`, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ?? '',
                'Accept': 'application/json',
            },
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.message ?? 'Error al reenviar la invitación.');
        }
        toast.success('Invitación reenviada');
    };

    const loadGroups = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/groups/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    const loadGuardians = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}&role=family`);
        return res.json();
    };

    const loadStudents = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}&role=student`);
        return res.json();
    };

    return (
        <MainLayout>
            <Head title="Users" />

            <PageHeader
                title="Usuarios"
                description="Gestión de todos los usuarios del sistema"
            />

            <div className="flex flex-col gap-4">
                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={handleSearch}
                            onKeyDown={handleSearchSubmit}
                            placeholder="Buscar por nombre, email..."
                        />
                    }
                    filters={
                        <>
                            <MultiSelectInput
                                placeholder="Rol"
                                value={selectedRoles}
                                onChange={handleRolesChange}
                                options={[
                                    { value: "admin",   label: "Admin"    },
                                    { value: "sop",     label: "SOP"      },
                                    { value: "teacher", label: "Profesor" },
                                    { value: "student", label: "Alumno"   },
                                    { value: "family",  label: "Familia"  },
                                ]}
                                className="w-44"
                            />
                            <MultiSelectInput
                                placeholder="Estado"
                                value={selectedStatuses}
                                onChange={(v) => applyFilter({ statuses: v.join(',') })}
                                options={[
                                    { value: "active",   label: "Activo"   },
                                    { value: "inactive", label: "Inactivo" },
                                ]}
                                className="w-36"
                            />
                        </>
                    }
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                    actions={
                        <Button
                            icon={<UserPlus size={16} />}
                            iconPosition="left"
                            onClick={() => router.get("/admin/users/create")}
                        >
                            Nuevo usuario
                        </Button>
                    }
                />

                <Card className="py-1 px-0">
                    <UsersTable
                        users={users}
                        role="admin"
                        onEdit={handleEditUser}
                        onReport={(id) => router.get(`/admin/users/${id}/report`)}
                    />
                    <Pagination
                        currentPage={pagination.currentPage}
                        totalItems={pagination.totalItems}
                        pageSize={pagination.pageSize}
                        onPageChange={(page) => applyFilter({ page: String(page) })}
                    />
                </Card>
            </div>

            {selectedUser && (
                <UserSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    user={selectedUser}
                    availableRoles={availableRoles}
                    availableRelationTypes={availableRelationTypes}
                    loadGroups={loadGroups}
                    loadGuardians={loadGuardians}
                    loadStudents={loadStudents}
                    canManageAssignments={true}
                    canViewCollections={false}
                    onSave={handleSaveUser}
                    onDelete={(id) => handleDeleteUser(id)}
                    onResendInvitation={handleResendInvitation}
                />
            )}
        </MainLayout>
    );
}

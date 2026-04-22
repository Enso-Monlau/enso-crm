import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { RolesTable, RoleData } from '@/Components/modules/RolesTable';
import { RoleSlideOver, RoleSlideOverData } from '@/Components/modules/RoleSlideOver';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Button } from '@/Components/ui/Button';
import { AsyncOption } from '@/Components/shared/AsyncSelect';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Props {
    roles: RoleData[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Roles({ roles }: Props) {
    const [search, setSearch] = useState('');

    // SlideOver state
    const [slideOverOpen, setSlideOverOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<RoleSlideOverData | null>(null);

    const filtered = roles.filter((r) =>
        r.label.toLowerCase().includes(search.toLowerCase()) ||
        r.name.toLowerCase().includes(search.toLowerCase())
    );

    const handleEditRole = (id: string) => {
        fetch(`/api/roles/${id}`)
            .then((res) => res.json())
            .then((data: RoleSlideOverData) => {
                setSelectedRole(data);
                setSlideOverOpen(true);
            });
    };

    const handleSaveRole = (data: RoleSlideOverData) => {
        router.put(`/admin/roles/${data.id}`, data as any, {
            preserveState: true,
            onSuccess: () => setSlideOverOpen(false),
        });
    };

    const loadSlugs = async (query: string): Promise<AsyncOption[]> => {
        const res = await fetch(`/api/slugs/search?q=${encodeURIComponent(query)}`);
        return res.json();
    };

    return (
        <MainLayout>
            <PageHeader
                title="Roles y permisos"
                description="Gestión de roles del sistema y sus slugs de permisos asignados"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar rol..."
                            variant="compact"
                        />
                    }
                    actions={
                        <Button
                            icon={<Plus size={16} />}
                            iconPosition="left"
                            onClick={() => router.get('/admin/roles/create')}
                        >
                            Nuevo rol
                        </Button>
                    }
                />

                <div className="rounded-lg overflow-hidden outline outline-border-line">
                    <RolesTable
                        roles={filtered}
                        onEdit={handleEditRole}
                        onDelete={(id) => router.delete(`/admin/roles/${id}`)}
                    />
                </div>

            </div>

            {/* RoleSlideOver */}
            {selectedRole && (
                <RoleSlideOver
                    isOpen={slideOverOpen}
                    onClose={() => setSlideOverOpen(false)}
                    role={selectedRole}
                    loadSlugs={loadSlugs}
                    onSave={handleSaveRole}
                />
            )}
        </MainLayout>
    );
}
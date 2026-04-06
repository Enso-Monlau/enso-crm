import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import MainLayout from '../../../Layouts/MainLayout';
import { PageHeader } from '../../../Components/shared/PageHeader';
import { TableToolbar } from '../../../Components/shared/TableToolbar';
import { RolesTable, RoleData } from '../../../Components/modules/RolesTable';
import { SearchBar } from '../../../Components/shared/SearchBar';
import { Button } from '../../../Components/ui/Button';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Props {
    roles: RoleData[];
    // Sin paginación — los roles son pocos y estáticos, filtro client-side
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Roles({ roles }: Props) {
    const [search, setSearch] = useState('');

    const filtered = roles.filter((r) =>
        r.label.toLowerCase().includes(search.toLowerCase()) ||
        r.name.toLowerCase().includes(search.toLowerCase())
    );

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
                        onEdit={(id) => router.get(`/admin/roles/${id}/edit`)}
                        onDelete={(id) => router.delete(`/admin/roles/${id}`)}
                    />
                </div>

            </div>
        </MainLayout>
    );
}
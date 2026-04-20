import React, { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { RolesTable, RoleData } from '@/Components/modules/RolesTable';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Props {
    roles: RoleData[];
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Roles({ roles }: Props) {
    const [search, setSearch] = useState('');

    const filtered = roles.filter((r) =>
        r.label?.toLowerCase().includes(search.toLowerCase()) ||
        r.name?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <MainLayout>
            <Head title="Roles" />

            <PageHeader
                title="Roles y permisos"
                description="Roles del sistema y sus slugs de permisos asignados"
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
                />

                <div className="rounded-lg overflow-hidden border border-border-line">
                    <RolesTable roles={filtered} />
                </div>

            </div>
        </MainLayout>
    );
}

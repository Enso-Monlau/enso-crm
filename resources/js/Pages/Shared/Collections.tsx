import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Pagination } from '@/Components/shared/Pagination';
import { Button } from '@/Components/ui/Button';
import { CollectionCard, Stage } from '@/Components/shared/CollectionCard';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface CollectionListItem {
    id: string;
    name: string;
    description: string;
    stages: Stage[];
    gamesCount: number;
    dueDate?: string;
}

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    collections: CollectionListItem[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
    };
    canCreate: boolean;  // Admin/SOP pueden crear; Teacher solo lee
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Collections({ collections, pagination, filters, canCreate }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get(window.location.pathname, { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleEdit = (id: string) => {
        router.get(`${window.location.pathname}/${id}/edit`);
    };

    const handleDelete = (id: string) => {
        router.delete(`${window.location.pathname}/${id}`, {
            onBefore: () => confirm('¿Eliminar esta colección?'),
        });
    };

    return (
        <MainLayout>
            <PageHeader
                title="Colecciones"
                description="Conjuntos de juegos asignados a cursos"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar colección..."
                        />
                    }
                    actions={
                        canCreate ? (
                            <Button
                                icon={<Plus size={16} />}
                                iconPosition="left"
                                onClick={() => router.get(`${window.location.pathname}/create`)}
                            >
                                Nueva colección
                            </Button>
                        ) : undefined
                    }
                />

                {collections.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {collections.map((col) => (
                            <CollectionCard
                                key={col.id}
                                title={col.name}
                                description={col.description}
                                stages={col.stages}
                                onEdit={canCreate ? () => handleEdit(col.id) : undefined}
                                onDelete={canCreate ? () => handleDelete(col.id) : undefined}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="py-16 flex items-center justify-center text-text-muted text-sm">
                        No hay colecciones disponibles.
                    </div>
                )}

                <Pagination
                    currentPage={pagination.currentPage}
                    totalItems={pagination.totalItems}
                    pageSize={pagination.pageSize}
                    onPageChange={(page) => applyFilter({ page: String(page) })}
                />

            </div>
        </MainLayout>
    );
}

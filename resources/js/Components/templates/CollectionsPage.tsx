import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Library, Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Button } from '@/Components/ui/Button';
import { CollectionCard } from '@/Components/shared/CollectionCard';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Stage = 'eso' | 'fp' | 'brand';

interface Collection {
    id: string;
    name: string;
    description: string;
    tags: string[];
    stages: Stage[];
    gamesCount: number;
}

export interface CollectionsPageProps {
    collections: Collection[];
    filters: { search?: string; tag?: string };
    availableTags?: string[];
    baseUrl: string;
    canCreate?: boolean;
    canDelete?: boolean;
    canEdit?: boolean;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function CollectionsPage({ collections, filters, availableTags = [], baseUrl, canCreate = true, canDelete = true, canEdit = true }: CollectionsPageProps) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get(`${baseUrl}/collections`, { ...filters, ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleDelete = (id: string) => {
        router.delete(`${baseUrl}/collections/${id}`, { preserveScroll: true });
    };

    return (
        <MainLayout>
            <Head title="Colecciones" />

            <div className="flex flex-col gap-6 p-6">

                <PageHeader
                    title="Colecciones"
                    description={`${collections.length} colección${collections.length !== 1 ? 'es' : ''}`}
                />

                <TableToolbar
                    search={
                        <SearchBar
                            variant="compact"
                            placeholder="Buscar colección..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') applyFilter({ search });
                            }}
                        />
                    }
                    filters={
                        availableTags.length > 0 ? (
                            <SelectInput
                                value={filters.tag ?? ''}
                                placeholder="Todas las etiquetas"
                                options={availableTags.map(t => ({ value: t, label: `#${t}` }))}
                                onChange={(e) => applyFilter({ tag: e.target.value })}
                                className="w-44"
                            />
                        ) : undefined
                    }
                    actions={
                        canCreate ? (
                            <Button
                                variant="primary"
                                icon={<Plus size={16} />}
                                onClick={() => router.visit(`${baseUrl}/collections/create`)}
                            >
                                Nueva Colección
                            </Button>
                        ) : undefined
                    }
                />

                {collections.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {collections.map((col) => (
                            <CollectionCard
                                key={col.id}
                                title={col.name}
                                description={col.description}
                                icon={<Library size={48} />}
                                onEdit={() => router.visit(`${baseUrl}/collections/${col.id}/edit`)}
                                onDelete={canDelete ? () => handleDelete(col.id) : undefined}
                                viewOnly={!canEdit}
                                onPlay={() => {}}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-24 gap-3 text-text-muted">
                        <Library size={40} className="opacity-30" />
                        <p className="text-sm font-medium font-sans">No hay colecciones todavía</p>
                    </div>
                )}

            </div>
        </MainLayout>
    );
}

import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Library, Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { Button } from '@/Components/ui/Button';
import { CollectionCard } from '@/Components/shared/CollectionCard';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Collection {
    id: string;
    name: string;
    description: string;
    tags: string[];
    gamesCount: number;
}

export interface CollectionsPageProps {
    collections: Collection[];
    filters: { search?: string; tags?: string };
    availableTags?: string[];
    baseUrl: string;
    canCreate?: boolean;
    canEdit?: boolean;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function CollectionsPage({ collections, filters, availableTags = [], baseUrl, canCreate = true, canEdit = true }: CollectionsPageProps) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get(`${baseUrl}/collections`, { ...filters, ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const hasFilters = !!(filters.search || filters.tags);

    const clearFilters = () => {
        setSearch('');
        router.get(`${baseUrl}/collections`, {}, { preserveState: false, replace: true });
    };

    const selectedTags = filters.tags ? filters.tags.split(',').filter(Boolean) : [];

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
                            <MultiSelectInput
                                value={selectedTags}
                                placeholder="Todas las etiquetas"
                                options={availableTags.map(t => ({ value: t, label: `#${t}` }))}
                                onChange={(v) => applyFilter({ tags: v.join(',') })}
                                className="w-48"
                            />
                        ) : undefined
                    }
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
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

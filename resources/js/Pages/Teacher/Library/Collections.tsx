import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Library, Plus } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { Button } from '@/Components/ui/Button';
import { CollectionCard } from '@/Components/shared/CollectionCard';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Stage = 'eso' | 'fp' | 'brand';

interface Collection {
    id: string;
    name: string;
    description: string;
    stages: Stage[];
    gamesCount: number;
}

interface Props {
    collections: Collection[];
    filters: { search?: string };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Collections({ collections, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/collections', { ...filters, ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const handleDelete = (id: string) => {
        router.delete(`/teacher/collections/${id}`, { preserveScroll: true });
    };

    return (
        <MainLayout>
            <Head title="Collections" />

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
                    actions={
                        <Button
                            variant="primary"
                            icon={<Plus size={16} />}
                            onClick={() => router.visit('/teacher/collections/create')}
                        >
                            Nueva Colección
                        </Button>
                    }
                />

                {collections.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {collections.map((col) => (
                            <CollectionCard
                                key={col.id}
                                title={col.name}
                                description={col.description}
                                stages={col.stages}
                                icon={<Library size={48} />}
                                onEdit={() => router.visit(`/teacher/collections/${col.id}/edit`)}
                                onDelete={() => handleDelete(col.id)}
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

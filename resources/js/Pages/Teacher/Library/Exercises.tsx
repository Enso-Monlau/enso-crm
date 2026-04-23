import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Package } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { SelectInput } from '@/Components/shared/SelectInput';
import { GameCard } from '@/Components/shared/GameCard';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Game {
    id: string;
    name: string;
    description: string;
    category: string;
    path: string;
}

interface Props {
    games: Game[];
    categories: { value: string; label: string }[];
    filters: { search?: string; category?: string };
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Exercises({ games, categories, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get('/teacher/exercises', { ...filters, ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <MainLayout>
            <Head title="Exercises" />

            <div className="flex flex-col gap-6 p-6">

                <PageHeader
                    title="Ejercicios"
                    description={`${games.length} juego${games.length !== 1 ? 's' : ''} disponible${games.length !== 1 ? 's' : ''}`}
                />

                <TableToolbar
                    search={
                        <SearchBar
                            variant="compact"
                            placeholder="Buscar juego..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') applyFilter({ search });
                            }}
                        />
                    }
                    filters={
                        <SelectInput
                            value={filters.category ?? ''}
                            placeholder="Todas las categorías"
                            options={categories}
                            onChange={(e) => applyFilter({ category: e.target.value })}
                        />
                    }
                />

                {games.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {games.map((game) => (
                            <GameCard
                                key={game.id}
                                variant="normal"
                                title={game.name}
                                description={game.description}
                                category={game.category}
                                icon={<Package size={48} />}
                                onPlay={() => window.open(game.path, '_blank')}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-24 gap-3 text-text-muted">
                        <Package size={40} className="opacity-30" />
                        <p className="text-sm font-medium font-sans">No se encontraron juegos</p>
                    </div>
                )}

            </div>
        </MainLayout>
    );
}

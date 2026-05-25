import { useState } from 'react';
import { router } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { MultiSelectInput } from '@/Components/shared/MultiSelectInput';
import { GameCard } from '@/Components/shared/GameCard';
import { Play, PlayableGame } from '@/Components/modules/Play';
import { GameSlideOver, GameSlideOverData } from '@/Components/modules/GameSlideOver';
import { Head } from '@inertiajs/react';
import { getGameIcon } from '@/Components/shared/gameIconMap';
import {Package} from 'lucide-react';
import { toast } from '@/lib/toast';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface Game {
    id: string;
    name: string;
    description: string;
    category: { id: string; name: string } | null;
    path: string;
    slug?: string;
    icon?: string | null;
    color?: string | null;
}

export interface ExercisesPageProps {
    games: Game[];
    categories: { value: string; label: string }[];
    filters: { search?: string; categories?: string };
    baseUrl: string;
    canEdit?: boolean;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function ExercisesPage({ games, categories, filters, baseUrl, canEdit = true }: ExercisesPageProps) {
    const [search, setSearch]                   = useState(filters.search ?? '');
    const [activeGame, setActiveGame]           = useState<PlayableGame | null>(null);
    const [editingGame, setEditingGame]         = useState<GameSlideOverData | null>(null);
    const [isSlideOverOpen, setIsSlideOverOpen] = useState(false);

    const applyFilter = (params: Record<string, string>) => {
        router.get(`${baseUrl}/exercises`, { ...filters, ...params }, {
            preserveState: true,
            replace: true,
        });
    };

    const hasFilters = !!(filters.search || filters.categories);

    const clearFilters = () => {
        setSearch('');
        router.get(`${baseUrl}/exercises`, {}, { preserveState: false, replace: true });
    };

    const selectedCategories = filters.categories ? filters.categories.split(',').filter(Boolean) : [];

    const handlePlay = (game: Game) => {
        setActiveGame({
            id:       game.id,
            slug:     game.slug,
            name:     game.name,
            subtitle: game.category?.name,
            gamePath: game.path,
        });
    };

    const handleEdit = (game: Game) => {
        setEditingGame({
            id: game.id, name: game.name, description: game.description,
            category: game.category?.id?.toString() ?? '',
            icon: game.icon ?? null,
            color: game.color ?? null,
        });
        setIsSlideOverOpen(true);
    };

    const handleSave = (data: GameSlideOverData) => {
        router.put(`${baseUrl}/exercises/${data.id}`, {
            name:        data.name,
            description: data.description,
            category_id: data.category,
            icon:        data.icon ?? null,
            color:       data.color ?? null,
        }, {
            preserveState: true,
            onSuccess: () => { setIsSlideOverOpen(false); toast.success('Ejercicio actualizado'); },
        });
    };

    return (
        <MainLayout>
            <Head title="Ejercicios" />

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
                        <MultiSelectInput
                            value={selectedCategories}
                            placeholder="Todas las categorías"
                            options={categories.filter(c => c.value !== '')}
                            onChange={(v) => applyFilter({ categories: v.join(',') })}
                            className="w-52"
                        />
                    }
                    onClearFilters={clearFilters}
                    hasActiveFilters={hasFilters}
                />

                {games.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {games.map((game) => (
                            <GameCard
                                key={game.id}
                                variant="normal"
                                color={game.color ? game.color : "00519f"}
                                title={game.name}
                                description={game.description}
                                category={game.category?.name}
                                icon={getGameIcon(game.icon, 48)}
                                onPlay={() => handlePlay(game)}
                                onEdit={() => handleEdit(game)}
                                viewOnly={!canEdit}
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

            {activeGame && (
                <Play
                    game={activeGame}
                    onClose={() => setActiveGame(null)}
                    onResult={() => setActiveGame(null)}
                />
            )}

            <GameSlideOver
                isOpen={isSlideOverOpen}
                onClose={() => setIsSlideOverOpen(false)}
                game={editingGame}
                categories={categories}
                onSave={handleSave}
                readOnly={!canEdit}
            />
        </MainLayout>
    );
}

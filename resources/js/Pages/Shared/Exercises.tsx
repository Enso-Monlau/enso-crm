import { useState } from 'react';
import { router } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { TableToolbar } from '@/Components/shared/TableToolbar';
import { SearchBar } from '@/Components/shared/SearchBar';
import { SelectInput } from '@/Components/shared/SelectInput';
import { Pagination } from '@/Components/shared/Pagination';
import { GameListItem } from '@/Components/shared/GameListItem';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface GameData {
    id: string;
    name: string;
    description: string;
    domain: GameDomain;
}

export type GameDomain =
    | 'language'
    | 'attention'
    | 'memory'
    | 'executive'
    | 'visuospatial'
    | 'musical'
    | 'voice';

interface PaginationMeta {
    currentPage: number;
    totalItems: number;
    pageSize: number;
}

interface Props {
    games: GameData[];
    pagination: PaginationMeta;
    filters: {
        search?: string;
        domain?: string;
    };
}

const DOMAIN_OPTIONS = [
    { value: 'language',     label: 'Lenguaje y lectura'   },
    { value: 'attention',    label: 'Atención'             },
    { value: 'memory',       label: 'Memoria'              },
    { value: 'executive',    label: 'Funciones ejecutivas' },
    { value: 'visuospatial', label: 'Visuoespacial'        },
    { value: 'musical',      label: 'Musical'              },
    { value: 'voice',        label: 'Voz'                  },
];

// ─── Página ───────────────────────────────────────────────────────────────────

export default function Exercises({ games, pagination, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilter = (params: Record<string, string>) => {
        router.get(window.location.pathname, { ...filters, ...params, page: '1' }, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <MainLayout>
            <PageHeader
                title="Ejercicios"
                description="Catálogo de todos los juegos cognitivos disponibles"
            />

            <div className="flex flex-col gap-4">

                <TableToolbar
                    search={
                        <SearchBar
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({ search })}
                            placeholder="Buscar ejercicio..."
                        />
                    }
                    filters={
                        <SelectInput
                            placeholder="Dominio cognitivo"
                            value={filters.domain ?? ''}
                            onChange={(e) => applyFilter({ domain: e.target.value })}
                            options={DOMAIN_OPTIONS}
                            className="w-52"
                        />
                    }
                />

                <div className="flex flex-col gap-2">
                    {games.length > 0 ? (
                        games.map((game) => (
                            <GameListItem
                                key={game.id}
                                variant="normal"
                                title={game.name}
                            />
                        ))
                    ) : (
                        <div className="py-16 flex items-center justify-center text-text-muted text-sm">
                            No hay ejercicios disponibles.
                        </div>
                    )}
                </div>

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

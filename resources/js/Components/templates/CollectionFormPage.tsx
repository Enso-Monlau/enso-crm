import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { Button } from '@/Components/ui/Button';
import { CollectionEditorCard } from '@/Components/modules/CollectionEditorCard';
import { GameSelectorPanel, GameOption } from '@/Components/modules/GameSelectorPanel';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface CollectionGame {
    id: string;
    name: string;
    iconType?: 'box' | 'brain' | 'puzzle';
    xp?: number;
    difficulty?: 'Baja' | 'Media' | 'Alta';
}

export interface CollectionFormPageProps {
    collection?: {
        id: string;
        name: string;
        description: string;
        tags: string[];
        groups: string[];
        games: CollectionGame[];
    };
    availableGames: GameOption[];
    baseUrl: string;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function CollectionFormPage({ collection, availableGames: initialAvailable, baseUrl }: CollectionFormPageProps) {
    const isEditing = !!collection?.id;

    const [games, setGames]       = useState<CollectionGame[]>(collection?.games ?? []);
    const [available, setAvailable] = useState<GameOption[]>(initialAvailable);
    const [editorKey, setEditorKey] = useState(0);

    const addGame = (gameId: string | number) => {
        const game = available.find((g) => g.id === gameId);
        if (!game) return;

        setGames((prev) => [...prev, { id: String(game.id), name: game.name, iconType: game.iconType }]);
        setAvailable((prev) => prev.filter((g) => g.id !== gameId));
        setEditorKey((k) => k + 1);
    };

    const handleSave = (data: any) => {
        const payload = { ...data, games };

        if (isEditing) {
            router.put(`${baseUrl}/collections/${collection!.id}`, payload, { preserveScroll: true });
        } else {
            router.post(`${baseUrl}/collections`, payload);
        }
    };

    // Dentro de CollectionForm.tsx
    useEffect(() => {
        setAvailable(initialAvailable);
    }, [initialAvailable]);
    return (
        <MainLayout>
            <Head title={isEditing ? collection!.name : 'Nueva Colección'} />

            <div className="flex flex-col gap-6 p-6">

                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        icon={<ArrowLeft size={16} />}
                        onClick={() => router.visit(`${baseUrl}/collections`)}
                    >
                        Colecciones
                    </Button>
                    <span className="text-text-muted text-sm">/</span>
                    <span className="text-xl font-bold font-sans text-text-main">
                        {isEditing ? collection!.name : 'Nueva Colección'}
                    </span>
                </div>

                <div className="grid grid-cols-[1fr_380px] gap-6 items-start">
                    <CollectionEditorCard
                        key={editorKey}
                        initialData={{
                            name: collection?.name ?? '',
                            description: collection?.description ?? '',
                            tags: collection?.tags ?? [],
                            groups: collection?.groups ?? [],
                            games,
                        }}
                        onSave={handleSave}
                    />

                    <div className="sticky top-6">
                        <GameSelectorPanel
                            availableGames={available}
                            onAddGame={addGame}
                        />
                    </div>
                </div>

            </div>
        </MainLayout>
    );
}

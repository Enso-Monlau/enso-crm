import { router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import MainLayout from '@/Layouts/MainLayout';
import { Button } from '@/Components/ui/Button';
import { CollectionEditorCard } from '@/Components/modules/CollectionEditorCard';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface CollectionGame {
    id: string;           // enso_collections_games.id
    gameId: string;
    name: string;
    iconType?: 'box' | 'brain' | 'puzzle';
    minErrors: number | null;
    maxErrors: number | null;
    minTime: number | null;
    maxTime: number | null;
    difficulty?: 'Baja' | 'Media' | 'Alta';
    xp?: number;
}

export interface CollectionEditData {
    id: string;
    name: string;
    description: string;
    tags: string[];
    groups: string[];     // nombres de los cursos asignados
    games: CollectionGame[];
}

interface Props {
    collection: CollectionEditData;
    backUrl: string;      // URL de vuelta (diferente según el rol que accede)
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function CollectionEdit({ collection, backUrl }: Props) {

    const handleSave = (data: { title: string; description: string; tags: string[]; groups: string[]; games: any[] }) => {
        router.put(`${window.location.pathname}`, {
            name: data.title,
            description: data.description,
            tags: data.tags,
            groups: data.groups,
            games: data.games,
        });
    };

    return (
        <MainLayout>
            <div className="mb-6">
                <Button
                    variant="ghost"
                    icon={<ArrowLeft size={16} />}
                    iconPosition="left"
                    onClick={() => router.get(backUrl)}
                >
                    Volver a colecciones
                </Button>
            </div>

            <CollectionEditorCard
                initialData={{
                    title:       collection.name,
                    description: collection.description,
                    tags:        collection.tags,
                    groups:      collection.groups,
                    games:       collection.games,
                }}
                onSave={handleSave}
                className="max-w-3xl"
            />
        </MainLayout>
    );
}

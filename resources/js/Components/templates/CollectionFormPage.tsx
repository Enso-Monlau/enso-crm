import { useState, useEffect } from "react";
import { router } from "@inertiajs/react";
import { ArrowLeft, Check, Save, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import MainLayout from "@/Layouts/MainLayout";
import { Button } from "@/Components/ui/Button";
import {
    CollectionEditorCard,
    CollectionMeta,
    CollectionGame,
    CollectionGroup,
} from "@/Components/modules/CollectionEditorCard";
import {
    GameSelectorPanel,
    GameOption,
} from "@/Components/modules/GameSelectorPanel";
import type { GameParams } from "@/Components/games/registry";
import { Head } from "@inertiajs/react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface CollectionFormPageProps {
    collection?: {
        id: string;
        name: string;
        description: string;
        dueDate?: string; // 'YYYY-MM-DDTHH:mm'
        tags: string[];
        groups: CollectionGroup[]; // [{ id, name }]
        games: CollectionGame[];
    };
    availableGames: GameOption[];
    baseUrl: string;
    readOnly?: boolean;
    canDelete?: boolean;
}

// ─── Template ─────────────────────────────────────────────────────────────────

export default function CollectionFormPage({
    collection,
    availableGames: initialAvailable,
    baseUrl,
    readOnly = false,
    canDelete = true,
}: CollectionFormPageProps) {
    const isEditing = !!collection?.id;

    const [editorData, setEditorData] = useState<CollectionMeta>({
        name: collection?.name ?? "",
        description: collection?.description ?? "",
        dueDate: collection?.dueDate,
        tags: collection?.tags ?? [],
        groups: collection?.groups ?? [],
    });
    const [games, setGames] = useState<CollectionGame[]>(
        collection?.games ?? [],
    );
    const [available, setAvailable] = useState<GameOption[]>(initialAvailable);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    useEffect(() => {
        setAvailable(initialAvailable);
    }, [initialAvailable]);

    const handleEditorChange = (data: CollectionMeta) => {
        setEditorData(data);
        setHasUnsavedChanges(true);
    };

    const addGame = (gameId: string | number) => {
        const game = available.find((g) => g.id === gameId);
        if (!game) return;
        setGames((prev) => [
            ...prev,
            {
                id: String(game.id),
                name: game.name,
                icon: game.icon,
                color: game.color,
            },
        ]);
        setAvailable((prev) => prev.filter((g) => g.id !== gameId));
        setHasUnsavedChanges(true);
    };

    const handleDelete = (id: string) => {
        toast.confirmDelete('¿Eliminar esta colección?', () => {
            router.delete(`${baseUrl}/collections/${id}`, {
                preserveScroll: true,
                onSuccess: () => toast.success('Colección eliminada'),
            });
        });
    };

    const deleteGame = (gameId: string) => {
        const game = games.find((g) => g.id === gameId);
        setGames((prev) => prev.filter((g) => g.id !== gameId));
        if (game) {
            setAvailable((prev) => [
                ...prev,
                { id: game.id, name: game.name, iconType: game.icon },
            ]);
        }
        setHasUnsavedChanges(true);
    };

    const handleUpdateGame = (gameId: string, params: GameParams) => {
        setGames((prev) =>
            prev.map((g) => (g.id === gameId ? { ...g, ...params } : g)),
        );
        setHasUnsavedChanges(true);
    };

    const handleSave = () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payload: any = {
            name: editorData.name,
            description: editorData.description,
            dueDate: editorData.dueDate || null,
            tags: editorData.tags,
            groups: editorData.groups,
            games: games.map((g) => ({
                id: g.id,
                riskRules: g.riskRules ?? [],
                xp: g.xp ?? null,
            })),
        };

        if (isEditing) {
            router.put(`${baseUrl}/collections/${collection!.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => { setHasUnsavedChanges(false); toast.success('Colección actualizada'); },
            });
        } else {
            router.post(`${baseUrl}/collections`, payload, {
                onSuccess: () => { setHasUnsavedChanges(false); toast.success('Colección creada'); },
            });
        }
    };

    return (
        <MainLayout>
            <Head title={isEditing ? collection!.name : "Nueva Colección"} />

            <div className="flex flex-col gap-6 p-6">
                {/* Cabecera */}
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() =>
                                router.visit(`${baseUrl}/collections`)
                            }
                            className="w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors"
                        >
                            <ArrowLeft size={16} />
                        </button>
                        <span className="text-xl font-bold font-sans text-text-main">
                            {isEditing ? collection!.name : "Nueva Colección"}
                        </span>
                    </div>
                    <div className="flex gap-4">

                    {!readOnly &&
                        (hasUnsavedChanges ? (
                            <Button
                                variant="primary"
                                icon={<Save size={16} />}
                                onClick={handleSave}
                            >
                                Confirmar cambios
                            </Button>
                        ) : (isEditing && (
                            <div className="flex items-center gap-1.5 text-sm text-state-success font-medium font-sans px-3 py-2 bg-state-success-subtle rounded-md">
                                <Check size={15} strokeWidth={2.5} />
                                Cambios guardados
                            </div>
                        )))}

                     
                    </div>
                    
                </div>

                <div
                    className={
                        readOnly
                            ? "w-full"
                            : "grid grid-cols-[1fr_380px] gap-6 items-start"
                    }
                >
                    <CollectionEditorCard
                        data={editorData}
                        games={games}
                        onChange={readOnly ? () => {} : handleEditorChange}
                        onDeleteGame={readOnly ? () => {} : deleteGame}
                        onUpdateGame={readOnly ? undefined : handleUpdateGame}
                        onDeleteCollection={!readOnly && canDelete && collection?.id ? () => handleDelete(collection!.id) : undefined}
                        readOnly={readOnly}
                        initialEditing={!readOnly}
                    />
                    {!readOnly && (
                        <div className="sticky top-6">
                            <GameSelectorPanel
                                availableGames={available}
                                onAddGame={addGame}
                            />
                        </div>
                    )}
                </div>
            </div>
        </MainLayout>
    );
}

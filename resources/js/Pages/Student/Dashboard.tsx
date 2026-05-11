import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Package } from 'lucide-react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { MoodSelector, MoodValue } from '@/Components/shared/MoodSelector';
import { RecentActivityList, ActivityEntry } from '@/Components/shared/RecentActivityList';
import { GameCard } from '@/Components/shared/GameCard';
import { Play, PlayableGame, GameResult } from '@/Components/modules/Play';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PendingGame {
    /** collection_game_id — enviado al endpoint POST /student/game/{id}/result */
    id: string;
    /** Slug del juego — usado por Play.tsx para buscar el componente React en el registry */
    slug?: string;
    name: string;
    collectionName: string;
    dueLabel: string;
    color?: string;
    /** URL de fallback para iframe si el slug no está en el registry */
    gamePath: string;
}

interface Props {
    studentName: string;
    todayMood: MoodValue | null;
    pendingGames: PendingGame[];
    weekActivity: ActivityEntry[];
    monthActivity: ActivityEntry[];
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function StudentDashboard({
    studentName,
    todayMood,
    pendingGames,
    weekActivity,
    monthActivity,
}: Props) {
    const [activeGame, setActiveGame] = useState<PlayableGame | null>(null);

    const handleMoodSelect = (mood: MoodValue) => {
        router.post('/student/mood', { mood }, { preserveState: true });
    };

    const handlePlayGame = (game: PendingGame) => {
        setActiveGame({
            id:       game.id,           // collection_game_id
            slug:     game.slug,         // para el registry slug→componente
            name:     game.name,
            subtitle: game.collectionName,
            gamePath: game.gamePath,     // fallback iframe
        });
    };

    const handleGameResult = (gameId: string, result: GameResult) => {
        router.post(
            `/student/game/${gameId}/result`,
            { numErrors: result.numErrors, duration: result.duration },
            {
                preserveState: true,
                onSuccess: () => setActiveGame(null),
            },
        );
    };

    return (
        <GamifiedLayout>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-6">

                {/* Saludo */}
                <div>
                    <h1 className="text-2xl font-bold text-text-main font-sans">
                        Hola, {studentName} 👋
                    </h1>
                    <p className="text-sm text-text-muted font-sans mt-1">
                        ¿Qué tal estás hoy?
                    </p>
                </div>

                {/* Selector de ánimo */}
                <MoodSelector
                    initialMood={todayMood}
                    onSelect={handleMoodSelect}
                />

                {/* Actividades pendientes */}
                {pendingGames.length > 0 && (
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-semibold text-text-main font-sans">
                                Actividades pendientes
                            </h2>
                            <span className="text-xs font-semibold bg-brand-surface text-brand-primary px-3 py-1 rounded-full font-sans">
                                {pendingGames.length} juego{pendingGames.length !== 1 ? 's' : ''}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {pendingGames.map((game) => (
                                <GameCard
                                    key={game.id}
                                    variant="gamified"
                                    title={game.name}
                                    category={game.collectionName}
                                    description={game.dueLabel}
                                    icon={<Package size={32} />}
                                    onPlay={() => handlePlayGame(game)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Actividad reciente */}
                <RecentActivityList
                    weekEntries={weekActivity}
                    monthEntries={monthActivity}
                />

            </div>

            {/* Overlay del juego */}
            {activeGame && (
                <Play
                    game={activeGame}
                    onClose={() => setActiveGame(null)}
                    onResult={handleGameResult}
                />
            )}
        </GamifiedLayout>
    );
}

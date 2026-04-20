import { useState, useEffect, useCallback } from 'react';
import { Play, X } from 'lucide-react';
import { router } from '@inertiajs/react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { MoodSelector, MoodValue } from '@/Components/shared/MoodSelector';
import { RecentActivityList, ActivityEntry } from '@/Components/shared/RecentActivityList';
import { Head } from '@inertiajs/react';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PendingGame {
    id: string;           // enso_collections_games.id
    name: string;
    collectionName: string;
    dueLabel: string;
    color?: string;
    gamePath: string;     // URL del juego externo a embeber en el iframe
}

interface GameResult {
    numErrors: number;
    duration: number;     // segundos
}

interface Props {
    studentName: string;
    todayMood: MoodValue | null;
    pendingGames: PendingGame[];
    weekActivity: ActivityEntry[];
    monthActivity: ActivityEntry[];
}

// ─── Tarjeta de juego pendiente ───────────────────────────────────────────────

const PendingGameCard: React.FC<{ game: PendingGame; onPlay: (game: PendingGame) => void }> = ({ game, onPlay }) => (
    <div
        className="bg-bg-card rounded-lg border border-border-line overflow-hidden cursor-pointer hover:border-brand-primary transition-colors"
        onClick={() => onPlay(game)}
    >
        <div
            className="h-18 flex items-center justify-center"
            style={{ backgroundColor: game.color ?? '#5D44A6' }}
        >
            <Play size={20} className="text-white fill-white opacity-80" />
        </div>

        <div className="p-2.5">
            <p className="text-sm font-semibold text-text-main font-sans truncate mb-0.5">
                {game.name}
            </p>
            <p className="text-xs text-text-muted font-sans truncate mb-2">
                {game.collectionName}
            </p>
            <div className="flex items-center justify-between">
                <span className="text-[10px] text-text-muted font-sans">{game.dueLabel}</span>
                <div
                    className="w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: game.color ?? '#5D44A6' }}
                >
                    <Play size={10} className="text-white fill-white" />
                </div>
            </div>
        </div>
    </div>
);

// ─── Overlay del reproductor de juego ────────────────────────────────────────

const GamePlayer: React.FC<{ game: PendingGame; onClose: () => void; onResult: (gameId: string, result: GameResult) => void }> = ({
    game,
    onClose,
    onResult,
}) => {
    // Escucha mensajes postMessage del juego (resultado al terminar)
    const handleMessage = useCallback((event: MessageEvent) => {
        if (event.data?.type === 'enso:game:result') {
            const result: GameResult = {
                numErrors: event.data.numErrors ?? 0,
                duration:  event.data.duration  ?? 0,
            };
            onResult(game.id, result);
        }
    }, [game.id, onResult]);

    useEffect(() => {
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [handleMessage]);

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
            {/* Barra superior */}
            <div className="flex items-center justify-between px-4 py-3 bg-black/80 backdrop-blur">
                <div className="flex flex-col">
                    <span className="text-white text-sm font-semibold font-sans">{game.name}</span>
                    <span className="text-white/50 text-xs font-sans">{game.collectionName}</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-white/70 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
                    aria-label="Cerrar juego"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Iframe del juego */}
            <iframe
                src={game.gamePath}
                className="flex-1 w-full border-none"
                title={game.name}
                allow="microphone; autoplay"
            />
        </div>
    );
};

// ─── Página principal ─────────────────────────────────────────────────────────

export default function StudentDashboard({
    studentName,
    todayMood,
    pendingGames,
    weekActivity,
    monthActivity,
}: Props) {
    const [activeGame, setActiveGame] = useState<PendingGame | null>(null);

    const handleMoodSelect = (mood: MoodValue) => {
        router.post('/student/mood', { mood }, { preserveState: true });
    };

    const handlePlayGame = (game: PendingGame) => {
        setActiveGame(game);
    };

    const handleCloseGame = () => {
        setActiveGame(null);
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
                                <PendingGameCard
                                    key={game.id}
                                    game={game}
                                    onPlay={handlePlayGame}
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

            {/* Overlay del juego (fuera del flujo normal, cubre toda la pantalla) */}
            {activeGame && (
                <GamePlayer
                    game={activeGame}
                    onClose={handleCloseGame}
                    onResult={handleGameResult}
                />
            )}
        </GamifiedLayout>
    );
}

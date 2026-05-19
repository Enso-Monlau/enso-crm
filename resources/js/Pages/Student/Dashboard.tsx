import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Package, Trophy, CalendarClock } from 'lucide-react';
import GamifiedLayout from '@/Layouts/GamifiedLayout';
import { MoodSelector, MoodValue } from '@/Components/shared/MoodSelector';
import { RecentActivityList, ActivityEntry } from '@/Components/shared/RecentActivityList';
import { GameCard } from '@/Components/shared/GameCard';
import { Play, PlayableGame, GameResult } from '@/Components/modules/Play';
import { Head } from '@inertiajs/react';
import type { GameParams } from '@/Components/games/registry';
import { getGameIcon } from '@/Components/shared/gameIconMap';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PendingGame {
    id: string;
    slug?: string;
    name: string;
    collectionName: string;
    dueLabel: string;
    color?: string;
    icon?: string;
    gamePath: string;
    xp?: number | null;
    params?: GameParams;
}


interface UpcomingSession {
    id: string;
    title: string;
    date: string;
    time: string;
}

interface Props {
    studentName: string;
    todayMood: MoodValue | null;
    pendingGames: PendingGame[];
    activities: ActivityEntry[];
    totalXp: number;
    upcomingSessions: UpcomingSession[];
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function StudentDashboard({
    studentName,
    todayMood,
    pendingGames,
    activities,
    totalXp,
    upcomingSessions,
}: Props) {
    const [activeGame, setActiveGame] = useState<PlayableGame | null>(null);

    const handleMoodSelect = (mood: MoodValue) => {
        router.post('/student/mood', { mood }, { preserveState: true });
    };

    const handlePlayGame = (game: PendingGame) => {
        setActiveGame({
            id:       game.id,
            slug:     game.slug,
            name:     game.name,
            subtitle: game.collectionName,
            gamePath: game.gamePath,
            params:   game.params,
            color:    game.color ? game.color : '00519f',
            icon:     game.icon,
        });
    };

    const handleGameResult = (gameId: string, result: GameResult) => {
        router.post(
            `/student/game/${gameId}/result`,
            { numErrors: result.numErrors, duration: result.duration, detail: result.detail ?? [], } as any,
            {
                preserveState: true,
                forceFormData: false,
                onSuccess: () => setActiveGame(null),
            },
        );
    };

    return (
        <GamifiedLayout>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-6">

                {/* Saludo + XP total */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-text-main font-sans">
                            Hola, {studentName} 
                        </h1>
                        <p className="text-sm text-text-muted font-sans mt-1">
                            ¿Qué tal estás hoy?
                        </p>
                    </div>
                        <div className="flex items-center gap-1.5 bg-brand-surface text-brand-primary px-4 py-2 rounded-full font-bold font-sans text-sm shrink-0 shadow-sm">
                            <Trophy size={16} />
                            {totalXp > 0 ? totalXp : 0} XP
                        </div>
                </div>

                {/* Selector de ánimo */}
                <MoodSelector
                    initialMood={todayMood}
                    onSelect={handleMoodSelect}
                />

                {/* Próximas citas */}
                {upcomingSessions.length > 0 && (
                    <div className="flex flex-col gap-3">
                        <h2 className="text-base font-semibold text-text-main font-sans flex items-center gap-2">
                            <CalendarClock size={16} className="text-brand-primary" />
                            Próximas citas
                        </h2>
                        <div className="flex flex-col gap-2">
                            {upcomingSessions.map((session) => (
                                <div
                                    key={session.id}
                                    className="flex items-center gap-3 p-3 bg-brand-surface rounded-lg border border-brand-primary/20"
                                >
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-text-main truncate">{session.title}</p>
                                        <p className="text-xs text-text-muted capitalize">
                                            {session.date} · {session.time}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Actividades pendientes */}
                {pendingGames.length > 0 && (
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-semibold text-text-main font-sans">
                                Actividades pendientes
                            </h2>
                            <span className="text-xs font-semibold bg-brand-surface px-3 py-1 rounded-full font-sans" >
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
                                    color={game.color}
                                    icon={getGameIcon(game.icon)}
                                    xpReward={game.xp ?? 0}
                                    onPlay={() => handlePlayGame(game)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Actividad reciente */}
                <RecentActivityList
                    entries={activities}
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

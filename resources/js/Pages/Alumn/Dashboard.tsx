import React from 'react';
import { Play } from 'lucide-react';
import { router } from '@inertiajs/react';
import GamifiedLayout from '../../Layouts/GamifiedLayout';
import { MoodSelector, MoodValue } from '../../Components/shared/MoodSelector';
import { RecentActivityList, ActivityEntry } from '../../Components/shared/RecentActivityList';
import { GameCard } from '../../Components/shared/GameCard';

interface PendingGame {
    id: string;
    name: string;
    collectionName: string;
    dueLabel: string;      
    color?: string;        
}

interface Props {
    studentName: string;
    todayMood: MoodValue | null;
    pendingGames: PendingGame[];
    weekActivity: ActivityEntry[];
    monthActivity: ActivityEntry[];
}

const PendingGameCard: React.FC<{ game: PendingGame }> = ({ game }) => (
    <div
        className="bg-bg-card rounded-xl border border-border-line overflow-hidden cursor-pointer hover:border-brand-primary transition-colors"
        onClick={() => router.get(`/alumn/games/${game.id}`)}
    >
        {/* Thumb */}
        <div
            className="h-18 flex items-center justify-center"
            style={{ backgroundColor: game.color ?? '#5D44A6' }}
        >
            <Play size={20} className="text-white fill-white opacity-80" />
        </div>

        {/* Body */}
        <div className="p-2.5">
            <p className="text-[13px] font-semibold text-text-main font-sans truncate mb-0.5">
                {game.name}
            </p>
            <p className="text-[11px] text-text-muted font-sans truncate mb-2">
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

export default function AlumnDashboard({
    studentName,
    todayMood,
    pendingGames,
    weekActivity,
    monthActivity,
}: Props) {

    const handleMoodSelect = (mood: MoodValue) => {
        // TODO: POST /alumn/mood
        console.log('Mood seleccionado:', mood);
    };

    return (
        <GamifiedLayout>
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
                                <PendingGameCard key={game.id} game={game} />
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
        </GamifiedLayout>
    );
}
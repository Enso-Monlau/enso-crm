import { useState } from 'react';
import { WordsBox } from '@/Components/games/language/WordsBox';
import { KnownWords } from '@/Components/games/language/KnownWords';
import { GoNoGo } from '@/Components/games/attention/Gonogo';
import { SustainedAttention } from '@/Components/games/attention/SustainedAttention';
import {TowerOfHanoi} from "@/Components/games/planning/TowerOfHanoi";
import { LogicalSequences } from '@/Components/games/planning/LogicalSequences';
import { TrailMaking } from '@/Components/games/planning/TrailMaking';
import { ReverseSequence } from '@/Components/games/memory/ReverseSequence';
import { de, tr } from 'zod/locales';

const GAME_CATEGORIES = {
  Lenguaje: {
    WordsBox: WordsBox,
    KnownWords: KnownWords,
  },
  Atención: {
    GoNoGo: GoNoGo,
    SustainedAttention: SustainedAttention,
  },
  Planificacion: {
    TowerOfHanoi: TowerOfHanoi,
    LogicalSequences: LogicalSequences,
    TrailMaking: TrailMaking,
  },
  Memoria: {
    ReverseSequence: ReverseSequence,},
} as const;

type GameKey = {
  [Cat in keyof typeof GAME_CATEGORIES]: keyof (typeof GAME_CATEGORIES)[Cat];
}[keyof typeof GAME_CATEGORIES];

const ALL_GAMES = Object.values(GAME_CATEGORIES).reduce(
  (acc, cat) => ({ ...acc, ...cat }),
  {} as Record<string, React.ComponentType<{ onGameComplete: (result: unknown) => void }>>
);

export default function DevPlayground() {
  const [active, setActive] = useState<string | null>(null);

  const handleComplete = (result: unknown) => {
    console.log('Game result:', result);
    alert(`Juego completado. Aciertos: ${(result as any).summary.correctAnswers}/${(result as any).summary.totalAnswers}`);
    setActive(null);
  };

  const ActiveGame = active ? ALL_GAMES[active] : null;

  return (
    <div className="min-h-screen bg-bg-app p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-text-main">Prueba de los Juegos</h1>

        <div className="space-y-4">
          {Object.entries(GAME_CATEGORIES).map(([category, games]) => (
            <div key={category}>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">
                {category}
              </h2>
              <div className="flex gap-2 flex-wrap">
                {Object.keys(games).map(key => (
                  <button
                    key={key}
                    onClick={() => setActive(key)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-opacity ${
                      active === key
                        ? 'bg-brand-primary text-white opacity-100 ring-2 ring-brand-primary ring-offset-2'
                        : 'bg-brand-primary text-white hover:opacity-90'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {ActiveGame && (
          <div className="bg-bg-card rounded-lg shadow p-4">
            <ActiveGame onGameComplete={handleComplete} />
          </div>
        )}
      </div>
    </div>
  );
}

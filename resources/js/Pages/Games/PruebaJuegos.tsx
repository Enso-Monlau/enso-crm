import { useState } from 'react';
import { WordsBox } from '@/Components/games/WordsBox';
import { KnownWords } from '@/Components/games/KnownWords';

const GAMES = {
  WordsBox: WordsBox,
  KnownWords: KnownWords,
};

export default function DevPlayground() {
  const [active, setActive] = useState<keyof typeof GAMES | null>(null);

  const handleComplete = (result: unknown) => {
    console.log('Game result:', result);
    alert(`Juego completado. Aciertos: ${(result as any).summary.correctAnswers}/${(result as any).summary.totalAnswers}`);
    setActive(null);
  };

  const ActiveGame = active ? GAMES[active] : null;

  return (
    <div className="min-h-screen bg-bg-app p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-text-main">Prueba de los Juegos</h1>

        <div className="flex gap-2 flex-wrap">
          {Object.keys(GAMES).map(key => (
            <button
              key={key}
              onClick={() => setActive(key as keyof typeof GAMES)}
              className="px-4 py-2 rounded-md bg-brand-primary text-white text-sm font-medium hover:opacity-90"
            >
              {key}
            </button>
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

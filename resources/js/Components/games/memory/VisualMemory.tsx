import React, { useState, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import {
  Eye,
  EyeOff,
  Repeat,
  Timer,
  Grid3x3,
  Brain,
  Target,
  TrendingUp,
  PartyPopper,
} from 'lucide-react';
import { VisualMemoryResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS      = 10;
const GRID_SIZE         = 4;
const FEEDBACK_DURATION = 1100;

function symbolsForRound(round: number): number {
  // 3, 3, 4, 4, 5, 5, 6, 6, 7, 7
  return 3 + Math.floor(round / 2);
}

const EXPOSE_TIME_MS = 2500;

function exposeTimeForRound(_round: number): number {
  return EXPOSE_TIME_MS;
}

// ─── Symbol / color pools ─────────────────────────────────────────────────────

const ALL_SYMBOLS   = ['★', '●', '▲', '■', '♦', '✿', '☾', '⬟'];
const SYMBOL_COLORS = [
  'text-red-500', 'text-blue-500', 'text-green-600', 'text-yellow-500',
  'text-purple-500', 'text-pink-500', 'text-orange-500', 'text-teal-500',
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlacedSymbol {
  cellIndex:  number;
  symbol:     string;
  colorClass: string;
}

interface RoundResult {
  round:          number;
  symbolCount:    number;
  askedSymbol:    string;
  correctCell:    number;
  chosenCell:     number;
  correct:        boolean;
  spatialError:   boolean;
  responseTimeMs: number;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers:         number;
    totalRounds:         number;
    correctAnswers:      number;
    accuracy:            number;
    averageResponseTime: number;
    spatialErrors:       number;
    maxCapacity:         number;
    stabilityScore:      number;
  };
  detailedResults: RoundResult[];
}

interface VisualMemoryProps {
    onGameComplete: (result: VisualMemoryResult) => void;
}

type Phase = 'instrucciones' | 'exposicion' | 'recuerdo' | 'feedback' | 'fin';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function randomSample<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function adjacentCells(idx: number): number[] {
  const row = Math.floor(idx / GRID_SIZE);
  const col = idx % GRID_SIZE;
  const result: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr, nc = col + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
        result.push(nr * GRID_SIZE + nc);
      }
    }
  }
  return result;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const VisualMemory: React.FC<VisualMemoryProps> = ({ onGameComplete }) => {
  const [phase,       setPhase]       = useState<Phase>('instrucciones');
  const [round,       setRound]       = useState(0);
  const [placed,      setPlaced]      = useState<PlacedSymbol[]>([]);
  const [askedSymbol, setAskedSymbol] = useState<PlacedSymbol | null>(null);
  const [chosenCell,  setChosenCell]  = useState<number | null>(null);
  const [results,     setResults]     = useState<RoundResult[]>([]);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [exposeMs,    setExposeMs]    = useState(2600);
  const [countdown,   setCountdown]   = useState(0);

  const timerRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const gameStartRef = useRef<number>(0);

  // ── Build a round ──────────────────────────────────────────────────────────

  const startRound = useCallback((roundIdx: number) => {
    const count   = symbolsForRound(roundIdx);
    const expTime = exposeTimeForRound(roundIdx);

    const cells    = randomSample(Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i), count);
    const symPool  = randomSample(ALL_SYMBOLS, count);
    const colPool  = randomSample(SYMBOL_COLORS, count);

    const placedSymbols: PlacedSymbol[] = cells.map((cell, i) => ({
      cellIndex:  cell,
      symbol:     symPool[i],
      colorClass: colPool[i],
    }));

    const asked = placedSymbols[Math.floor(Math.random() * placedSymbols.length)];

    setPlaced(placedSymbols);
    setAskedSymbol(asked);
    setChosenCell(null);
    setLastCorrect(null);
    setExposeMs(expTime);
    setCountdown(expTime);
    setPhase('exposicion');

    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 100) {
          clearInterval(timerRef.current!);
          startTimeRef.current = Date.now();
          setPhase('recuerdo');
          return 0;
        }
        return c - 100;
      });
    }, 100);
  }, []);

  const beginGame = () => {
    setRound(0);
    setResults([]);
    gameStartRef.current = Date.now();
    startRound(0);
  };

  // ── Cell click (recall phase) ──────────────────────────────────────────────

  const handleCellClick = (idx: number) => {
    if (phase !== 'recuerdo' || !askedSymbol) return;

    const elapsed   = Date.now() - startTimeRef.current;
    const correct   = idx === askedSymbol.cellIndex;
    const isSpatial = !correct && adjacentCells(askedSymbol.cellIndex).includes(idx);

    const result: RoundResult = {
      round:          round + 1,
      symbolCount:    placed.length,
      askedSymbol:    askedSymbol.symbol,
      correctCell:    askedSymbol.cellIndex,
      chosenCell:     idx,
      correct,
      spatialError:   isSpatial,
      responseTimeMs: elapsed,
    };

    const newResults = [...results, result];
    setResults(newResults);
    setChosenCell(idx);
    setLastCorrect(correct);
    setPhase('feedback');

    setTimeout(() => {
      const nextRound = round + 1;
      if (nextRound >= TOTAL_ROUNDS) {
        const totalCorrect = newResults.filter(r => r.correct).length;
        const avgTime      = Math.round(newResults.reduce((s, r) => s + r.responseTimeMs, 0) / newResults.length);
        const maxCap       = newResults.filter(r => r.correct).reduce((m, r) => Math.max(m, r.symbolCount), 0);

        setPhase('fin');
        setTimeout(() => {
          onGameComplete({
            numErrors: TOTAL_ROUNDS - totalCorrect,
            duration: Date.now() - gameStartRef.current,
            detail: [
              {
                gameType: 'visualmemory',
                totalAnswers:        TOTAL_ROUNDS,
                totalRounds:         TOTAL_ROUNDS,
                correctAnswers:      totalCorrect,
                accuracy:            Math.round((totalCorrect / TOTAL_ROUNDS) * 100),
                averageResponseTime: avgTime,
                spatialErrors:       newResults.filter(r => r.spatialError).length,
                maxCapacity:         maxCap,
                stabilityScore:      Math.round((totalCorrect / TOTAL_ROUNDS) * 100),
                detailedResults: newResults,
              }
            ],
          });
        }, 0);
      } else {
        setRound(nextRound);
        startRound(nextRound);
      }
    }, FEEDBACK_DURATION);
  };

  const exposeProgress = exposeMs > 0 ? (countdown / exposeMs) * 100 : 0;

  // ── RENDER: Instrucciones ──────────────────────────────────────────────────

  if (phase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Visual Memory</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Aparecerán varios símbolos en una cuadrícula durante unos segundos. Luego
            te preguntaremos <strong>dónde estaba uno de ellos</strong>. ¡Toca la celda correcta!
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Grid3x3 className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Cuadrícula</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">4 × 4</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Exposición</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">2.5s</span>
          </Card>
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          {[
            { icon: <Eye className="w-4 h-4" />,    n: '1', text: 'Memoriza todos los símbolos' },
            { icon: <EyeOff className="w-4 h-4" />, n: '2', text: 'Desaparecen de la pantalla' },
            { icon: <Target className="w-4 h-4" />, n: '3', text: '¿Dónde estaba este símbolo?' },
          ].map(s => (
            <div key={s.n} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-surface">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold font-sans">
                {s.n}
              </span>
              <span className="text-xs font-medium text-brand-primary font-sans flex items-center gap-1.5">
                {s.icon} {s.text}
              </span>
            </div>
          ))}
        </div>

        <Button onClick={beginGame} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Fin ─────────────────────────────────────────────────────────────

  if (phase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-brand-surface">
          <PartyPopper className="w-8 h-8 text-brand-primary" />
        </div>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Lo has conseguido!</h2>
        <p className="text-text-muted text-sm font-sans">Calculando tu puntuación…</p>
      </div>
    );
  }

  // ── RENDER: Jugando ─────────────────────────────────────────────────────────

  const isExpose   = phase === 'exposicion';
  const isRecuerdo = phase === 'recuerdo';
  const isFeedback = phase === 'feedback';

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* HUD */}
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <Badge
          label={`Ronda ${round + 1} / ${TOTAL_ROUNDS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <Badge
          label={`${placed.length} símbolo${placed.length > 1 ? 's' : ''}`}
          variant="gray"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
      </div>

      {/* Expose progress bar */}
      {isExpose && (
        <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-none"
            style={{ width: `${exposeProgress}%` }}
          />
        </div>
      )}

      {/* Phase banner */}
      <div className={`
        flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold font-sans
        transition-all duration-200
        ${isExpose                    ? 'bg-brand-surface text-brand-primary' : ''}
        ${isRecuerdo                  ? 'bg-state-warning-subtle text-state-warning' : ''}
        ${isFeedback && lastCorrect   ? 'bg-state-success-subtle text-state-success' : ''}
        ${isFeedback && !lastCorrect  ? 'bg-state-error-subtle text-state-error' : ''}
      `}>
        {isExpose && (
          <><Eye className="w-4 h-4" /> Memoriza los símbolos…</>
        )}
        {isRecuerdo && askedSymbol && (
          <span className="flex items-center gap-2">
            <EyeOff className="w-4 h-4" />
            ¿Dónde estaba el
            <span className={`text-2xl leading-none ${askedSymbol.colorClass}`}>
              {askedSymbol.symbol}
            </span>
            ?
          </span>
        )}
        {isFeedback && lastCorrect  && <><Brain className="w-4 h-4" /> ¡Correcto!</>}
        {isFeedback && !lastCorrect && <><Target className="w-4 h-4" /> Incorrecto — aquí estaba</>}
      </div>

      {/* Grid */}
      <div
        className="grid gap-2 mx-auto w-full"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`, maxWidth: 320 }}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, idx) => {
          const sym = placed.find(p => p.cellIndex === idx);

          const isCorrectCell = isFeedback && idx === askedSymbol?.cellIndex;
          const isWrongChoice = isFeedback && idx === chosenCell && idx !== askedSymbol?.cellIndex;

          return (
            <button
              key={idx}
              onClick={() => handleCellClick(idx)}
              disabled={!isRecuerdo}
              className={[
                'aspect-square rounded-lg border-2 flex items-center justify-center text-2xl',
                'transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',

                isExpose && sym  ? 'bg-brand-surface border-brand-primary/30' : '',
                isExpose && !sym ? 'bg-bg-card border-border-line cursor-default' : '',

                isRecuerdo
                  ? 'bg-bg-card border-border-line hover:border-brand-primary hover:bg-brand-surface cursor-pointer active:scale-95'
                  : '',

                isCorrectCell ? 'bg-state-success-subtle border-state-success scale-105' : '',
                isWrongChoice ? 'bg-state-error-subtle border-state-error' : '',
                isFeedback && !isCorrectCell && !isWrongChoice
                  ? 'bg-bg-card border-border-line cursor-default opacity-40'
                  : '',
              ].filter(Boolean).join(' ')}
            >
              {isExpose && sym && (
                <span className={sym.colorClass}>{sym.symbol}</span>
              )}
              {isCorrectCell && (
                <span className={askedSymbol?.colorClass ?? ''}>{askedSymbol?.symbol}</span>
              )}
              {isWrongChoice && (
                <span className="text-state-error text-lg">✕</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Round history */}
      {results.length > 0 && (
        <div className="flex gap-1.5 flex-wrap justify-center pt-1">
          {results.map(r => (
            <div
              key={r.round}
              title={`Ronda ${r.round}: ${r.correct ? 'Correcto' : r.spatialError ? 'Error espacial' : 'Incorrecto'}`}
              className={`
                w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold
                ${r.correct
                  ? 'bg-state-success text-white'
                  : r.spatialError
                    ? 'bg-state-warning text-white'
                    : 'bg-state-error-subtle text-state-error border border-state-error/30'
                }
              `}
            >
              {r.correct ? '✓' : '✕'}
            </div>
          ))}
        </div>
      )}

      {/* Footer stats */}
      {results.length > 0 && (
        <div className="flex gap-3 justify-center flex-wrap pt-1 border-t border-border-line">
          <div className="flex items-center gap-1.5 text-xs text-text-muted font-sans">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>
              Aciertos:{' '}
              <strong className="text-text-main">
                {results.filter(r => r.correct).length} / {results.length}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-text-muted font-sans">
            <Brain className="w-3.5 h-3.5" />
            <span>
              Errores espaciales:{' '}
              <strong className="text-text-main">{results.filter(r => r.spatialError).length}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

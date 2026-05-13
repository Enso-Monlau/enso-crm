import React, { useState, useRef, useEffect, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';

import {
  BookOpen,
  Zap,
  BarChart2,
  CheckCircle,
  XCircle,
  PartyPopper,
  Trophy,
} from 'lucide-react';

import { LexicalDecisionResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

type WordFrequency = 'high' | 'low';
type WordType = 'real' | 'pseudo';

interface Trial {
  word: string;
  type: WordType;
  frequency: WordFrequency;
  length: number;
}

interface TrialResult {
  trialNumber: number;
  word: string;
  wordType: WordType;
  frequency: WordFrequency;
  length: number;
  response: WordType | null;
  correct: boolean;
  responseTime: number;
  timeout: boolean;
}

interface LexicalDecisionProps {
  onGameComplete: (result: LexicalDecisionResult) => void;
}

// ─── Word bank ────────────────────────────────────────────────────────────────

const REAL_HIGH: string[] = [
  'casa',
  'perro',
  'agua',
  'libro',
  'mesa',
  'verde',
  'cielo',
  'mano',
  'cara',
  'noche',
  'tiempo',
  'gente',
  'cosa',
  'vida',
  'mundo',
  'trabajo',
  'año',
  'forma',
  'parte',
  'lugar',
];

const REAL_LOW: string[] = [
  'cóncavo',
  'efímero',
  'lóbrego',
  'páramo',
  'crisol',
  'fétido',
  'ábaco',
  'prístino',
  'féretro',
  'vórtice',
  'cénit',
  'légamo',
  'proclive',
  'mástil',
  'tórrido',
  'cómputo',
  'ígneo',
  'légamo',
  'sórdido',
  'rémora',
];

const PSEUDO: string[] = [
  'branto',
  'mesula',
  'torva',
  'clapiz',
  'nestro',
  'vimpo',
  'dretal',
  'flucon',
  'respal',
  'mabro',
  'telgan',
  'prufas',
  'lormes',
  'gebral',
  'sorfan',
  'mictro',
  'dalpen',
  'ruspan',
  'colfes',
  'noptir',
  'trebaz',
  'fumelo',
  'cantre',
  'molfas',
  'purbel',
  'destom',
  'renfas',
  'crumpo',
  'labsel',
  'vordas',
];

// ─── Config ───────────────────────────────────────────────────────────────────

const GAME_CONFIG = {
  totalTrials: 20,
  displayTime: 2000,
  interTrialDelay: 400,
};

// ─── Trial generator ──────────────────────────────────────────────────────────

function buildTrialList(): Trial[] {
  const shuffle = <T,>(arr: T[]): T[] =>
    [...arr].sort(() => Math.random() - 0.5);

  const highReal = shuffle(REAL_HIGH)
    .slice(0, 5)
    .map(w => ({
      word: w,
      type: 'real' as WordType,
      frequency: 'high' as WordFrequency,
      length: w.length,
    }));

  const lowReal = shuffle(REAL_LOW)
    .slice(0, 5)
    .map(w => ({
      word: w,
      type: 'real' as WordType,
      frequency: 'low' as WordFrequency,
      length: w.length,
    }));

  const pseudo = shuffle(PSEUDO)
    .slice(0, 10)
    .map(w => ({
      word: w,
      type: 'pseudo' as WordType,
      frequency: 'low' as WordFrequency,
      length: w.length,
    }));

  return shuffle([...highReal, ...lowReal, ...pseudo]);
}

// ─── Component ────────────────────────────────────────────────────────────────

export const LexicalDecision: React.FC<LexicalDecisionProps> = ({
  onGameComplete,
}) => {
  const [gamePhase, setGamePhase] = useState<
    'instructions' | 'playing' | 'finished'
  >('instructions');

  const [trials, setTrials] = useState<Trial[]>([]);
  const [trialIndex, setTrialIndex] = useState(0);
  const [results, setResults] = useState<TrialResult[]>([]);
  const [wordVisible, setWordVisible] = useState(false);

  const trialStartRef = useRef<number | null>(null);

  const displayTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const resultsRef = useRef<TrialResult[]>([]);
  const trialIndexRef = useRef(0);
  const trialsRef = useRef<Trial[]>([]);

  const respondedRef = useRef(false);
  const gameStartRef = useRef<number>(0);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    trialIndexRef.current = trialIndex;
  }, [trialIndex]);

  useEffect(() => {
    trialsRef.current = trials;
  }, [trials]);

  useEffect(() => {
    return () =>
      clearTimeout(displayTimerRef.current ?? undefined);
  }, []);

  // ── Game flow ──────────────────────────────────────────────────────────────

  const startGame = () => {
    const list = buildTrialList();

    setTrials(list);
    setResults([]);
    setTrialIndex(0);

    gameStartRef.current = Date.now();

    setGamePhase('playing');

    setTimeout(() => runTrial(list, 0), 300);
  };

  const runTrial = (list: Trial[], idx: number) => {
    if (idx >= list.length) return;

    respondedRef.current = false;
    setWordVisible(false);

    setTimeout(() => {
      setWordVisible(true);

      trialStartRef.current = Date.now();

      displayTimerRef.current = setTimeout(() => {
        if (!respondedRef.current) {
          handleResponse(null, list, idx);
        }
      }, GAME_CONFIG.displayTime);
    }, GAME_CONFIG.interTrialDelay);
  };

  const handleResponse = useCallback(
    (
      response: WordType | null,
      listOverride?: Trial[],
      idxOverride?: number,
    ) => {
      if (respondedRef.current) return;

      respondedRef.current = true;

      clearTimeout(displayTimerRef.current ?? undefined);

      const list = listOverride ?? trialsRef.current;
      const idx = idxOverride ?? trialIndexRef.current;

      const trial = list[idx];

      if (!trial) return;

      const responseTime = trialStartRef.current
        ? Date.now() - trialStartRef.current
        : GAME_CONFIG.displayTime;

      const timeout = response === null;
      const correct = !timeout && response === trial.type;

      const result: TrialResult = {
        trialNumber: idx + 1,
        word: trial.word,
        wordType: trial.type,
        frequency: trial.frequency,
        length: trial.length,
        response,
        correct,
        responseTime,
        timeout,
      };

      setWordVisible(false);

      setResults(prev => {
        const updated = [...prev, result];

        resultsRef.current = updated;

        const nextIdx = idx + 1;

        if (nextIdx >= list.length) {
          setTimeout(() => finishGame(updated), 150);
        } else {
          setTimeout(() => {
            setTrialIndex(nextIdx);

            trialIndexRef.current = nextIdx;

            runTrial(list, nextIdx);
          }, 150);
        }

        return updated;
      });
    },
    [],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Keyboard support ──────────────────────────────────────────────────────

  useEffect(() => {
    if (gamePhase !== 'playing') return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'r') {
        handleResponse('real');
      }

      if (e.key === 'ArrowRight' || e.key === 'i') {
        handleResponse('pseudo');
      }
    };

    window.addEventListener('keydown', handler);

    return () => window.removeEventListener('keydown', handler);
  }, [gamePhase, handleResponse]);

  // ── Finish game ───────────────────────────────────────────────────────────

  const finishGame = (finalResults: TrialResult[]) => {
    setGamePhase('finished');

    const correct = finalResults.filter(r => r.correct);

    const realTrials = finalResults.filter(
      r => r.wordType === 'real',
    );

    const pseudo = finalResults.filter(
      r => r.wordType === 'pseudo',
    );

    const highFreq = finalResults.filter(
      r => r.frequency === 'high',
    );

    const lowFreq = finalResults.filter(
      r => r.frequency === 'low',
    );

    const avgRT = (arr: TrialResult[]) =>
      arr.length
        ? arr.reduce((s, r) => s + r.responseTime, 0) /
          arr.length
        : 0;

    const accuracy = (arr: TrialResult[]) =>
      arr.length
        ? Math.round(
            (arr.filter(r => r.correct).length / arr.length) * 100,
          )
        : 0;

    onGameComplete({
      numErrors: finalResults.length - correct.length,

      duration: Date.now() - gameStartRef.current,

      detail: [
        {
          gameType: 'lexical-decision',

          totalAnswers: finalResults.length,

          correctAnswers: correct.length,

          accuracy: Math.round(
            (correct.length / (finalResults.length || 1)) * 100,
          ),

          averageResponseTime: avgRT(finalResults),

          realWordAccuracy: accuracy(realTrials),

          pseudoWordAccuracy: accuracy(pseudo),

          highFreqAvgRT: avgRT(highFreq),

          lowFreqAvgRT: avgRT(lowFreq),

          highFreqErrors: highFreq.filter(r => !r.correct)
            .length,

          lowFreqErrors: lowFreq.filter(
            r => !r.correct && r.wordType === 'real',
          ).length,

          rtDelta: avgRT(pseudo) - avgRT(realTrials),

          timeouts: finalResults.filter(r => r.timeout).length,

          detailedResults: finalResults,
        },
      ],
    });
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const currentTrial = trials[trialIndex];

  const progressPct =
    trials.length > 0
      ? (trialIndex / trials.length) * 100
      : 0;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Instructions
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">
            Decisión Léxica
          </h2>

          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Aparecerá una palabra en pantalla. Tienes que
            decidir muy rápido si es una palabra{' '}
            <strong className="text-text-main">de verdad</strong> o si está{' '}
            <strong className="text-text-main">inventada</strong>.
            ¡Confía en tu instinto!
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-40">
            <BookOpen className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Total de palabras
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {GAME_CONFIG.totalTrials}
            </span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <Zap className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo por palabra
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {GAME_CONFIG.displayTime / 1000}s
            </span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <BarChart2 className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Variables medidas
            </span>

            <span className="text-sm font-semibold text-brand-primary font-sans">
              RT · Precisión
            </span>
          </Card>
        </div>

        {/* How to play */}
        <Card className="w-full max-w-md gap-3">
          <span className="text-sm font-semibold text-text-main font-sans">
            Cómo responder
          </span>

          <div className="flex gap-3 w-full">
            <div className="flex-1 flex flex-col items-center gap-2 bg-state-success-subtle rounded-lg px-3 py-3">
              <CheckCircle className="w-6 h-6 text-state-success" />

              <span className="text-xs font-bold text-state-success font-sans uppercase tracking-wide">
                Real
              </span>

              <span className="text-xs text-text-body font-sans text-center">
                Pulsa el botón verde o tecla ←
              </span>
            </div>

            <div className="flex-1 flex flex-col items-center gap-2 bg-state-error-subtle rounded-lg px-3 py-3">
              <XCircle className="w-6 h-6 text-state-error" />

              <span className="text-xs font-bold text-state-error font-sans uppercase tracking-wide">
                Inventada
              </span>

              <span className="text-xs text-text-body font-sans text-center">
                Pulsa el botón rojo o tecla →
              </span>
            </div>
          </div>

          <ul className="flex flex-col gap-1.5 w-full">
            {[
              'La palabra aparece solo 2 segundos, ¡así que ojo!',
              'Si no contestas a tiempo, se cuenta como fallo.',
              'Intenta ser rápido y acertar. ¡Las dos cosas cuentan!',
            ].map((t, i) => (
              <li
                key={i}
                className="text-xs text-text-muted font-sans flex items-start gap-1.5"
              >
                <span className="text-brand-primary font-bold">
                  ·
                </span>

                {t}
              </li>
            ))}
          </ul>
        </Card>

        <Button
          onClick={startGame}
          className="px-8 h-11 text-base"
        >
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Finished
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Playing
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <Badge
          label={`${trialIndex + 1} / ${trials.length}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold tabular-nums"
        />
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Word display */}
      <div
        className="
          relative flex items-center justify-center rounded-xl border-2
          min-h-44 select-none bg-bg-card border-border-line
        "
      >
        {wordVisible && currentTrial ? (
          <span
            className="text-4xl font-bold text-text-main font-sans tracking-wide"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {currentTrial.word}
          </span>
        ) : (
          <span className="text-2xl text-text-muted font-sans">
            ···
          </span>
        )}
      </div>

      {/* Response buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => handleResponse('real')}
          disabled={!wordVisible}
          className={[
            'flex flex-col items-center gap-1.5 py-4 px-3 rounded-xl border-2 font-sans',
            'transition-all duration-150 select-none focus:outline-none',
            'disabled:opacity-40 disabled:cursor-not-allowed',
            'border-state-success bg-state-success-subtle text-state-success',
            'hover:enabled:bg-state-success hover:enabled:text-white hover:enabled:shadow-md',
            'active:enabled:scale-95',
          ].join(' ')}
        >
          <CheckCircle className="w-6 h-6" />

          <span className="text-base font-bold uppercase tracking-wide">
            Real
          </span>

          <span className="text-xs opacity-70">
            tecla ← izquierda
          </span>
        </button>

        <button
          onClick={() => handleResponse('pseudo')}
          disabled={!wordVisible}
          className={[
            'flex flex-col items-center gap-1.5 py-4 px-3 rounded-xl border-2 font-sans',
            'transition-all duration-150 select-none focus:outline-none',
            'disabled:opacity-40 disabled:cursor-not-allowed',
            'border-state-error bg-state-error-subtle text-state-error',
            'hover:enabled:bg-state-error hover:enabled:text-white hover:enabled:shadow-md',
            'active:enabled:scale-95',
          ].join(' ')}
        >
          <XCircle className="w-6 h-6" />

          <span className="text-base font-bold uppercase tracking-wide">
            Inventada
          </span>

          <span className="text-xs opacity-70">
            tecla → derecha
          </span>
        </button>
      </div>
    </div>
  );
};

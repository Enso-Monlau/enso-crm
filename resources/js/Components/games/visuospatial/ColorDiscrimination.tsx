import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Eye, PartyPopper, Palette, Check, X, Lightbulb } from 'lucide-react';
import { ColorDiscriminationResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrialResult {
  correct: boolean;
  responseTime: number;
  targetHue: number;
  targetFamily: string;
  distractorHues: number[];
  selectedHue: number | null;
  timeout: boolean;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
  };
  detailedResults: TrialResult[];
  errorsByFamily: Record<string, number>;
}

interface ColorDiscriminationProps {
onGameComplete: (result: ColorDiscriminationResult) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_CONFIG = {
  totalTrials: 12,
  optionsPerTrial: 4,
  timeLimit: 8,          // seconds per trial
  // Each family: [centerHue, label]
  colorFamilies: [
    { hue: 120, label: 'verde',   saturation: 55, lightness: 42 },
    { hue: 35,  label: 'marrón',  saturation: 55, lightness: 35 },
    { hue: 210, label: 'azul',    saturation: 60, lightness: 48 },
    { hue: 10,  label: 'rojo',    saturation: 65, lightness: 45 },
    { hue: 280, label: 'violeta', saturation: 50, lightness: 48 },
    { hue: 55,  label: 'amarillo',saturation: 70, lightness: 48 },
  ],
  // Difficulty spread: how far apart the tones are (in hue degrees)
  difficultyLevels: [25, 18, 12, 8],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hsl(h: number, s: number, l: number) {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface ColorOption {
  hue: number;
  saturation: number;
  lightness: number;
  isTarget: boolean;
}

function generateTrial(trialIndex: number): {
  targetHue: number;
  targetFamily: string;
  options: ColorOption[];
  spread: number;
} {
  const diffLevel = Math.min(
    Math.floor(trialIndex / 3),
    GAME_CONFIG.difficultyLevels.length - 1
  );
  const spread = GAME_CONFIG.difficultyLevels[diffLevel];

  // Pick a random color family
  const family =
    GAME_CONFIG.colorFamilies[
      Math.floor(Math.random() * GAME_CONFIG.colorFamilies.length)
    ];

  // Target: the exact family center hue (slightly randomized)
  const targetHue = family.hue + Math.round((Math.random() - 0.5) * 6);

  // Distractors: same family, shifted by spread
  const offsets = shuffleArray([-spread, spread, -spread * 0.5, spread * 0.5]).slice(
    0,
    GAME_CONFIG.optionsPerTrial - 1
  );

  const distractors: ColorOption[] = offsets.map(offset => ({
    hue: targetHue + offset,
    saturation: family.saturation + Math.round((Math.random() - 0.5) * 8),
    lightness: family.lightness + Math.round((Math.random() - 0.5) * 6),
    isTarget: false,
  }));

  const targetOption: ColorOption = {
    hue: targetHue,
    saturation: family.saturation,
    lightness: family.lightness,
    isTarget: true,
  };

  const options = shuffleArray([targetOption, ...distractors]);

  return { targetHue, targetFamily: family.label, options, spread };
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ColorDiscrimination: React.FC<ColorDiscriminationProps> = ({
  onGameComplete,
}) => {
  const [gamePhase, setGamePhase] = useState<'instructions' | 'playing' | 'finished'>(
    'instructions'
  );
  const [trialIndex, setTrialIndex]       = useState(0);
  const [currentTrial, setCurrentTrial]   = useState<ReturnType<typeof generateTrial> | null>(null);
  const [results, setResults]             = useState<TrialResult[]>([]);
  const [timeLeft, setTimeLeft]           = useState(GAME_CONFIG.timeLimit);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedbackState, setFeedbackState] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const timerRef        = useRef<ReturnType<typeof setInterval> | null>(null);
  const trialStartRef   = useRef<number>(0);
  const resultsRef      = useRef<TrialResult[]>([]);
  const trialIndexRef   = useRef(0);
  const currentTrialRef = useRef<ReturnType<typeof generateTrial> | null>(null);
  const gameStartRef    = useRef<number>(0);

  useEffect(() => { resultsRef.current     = results;      }, [results]);
  useEffect(() => { trialIndexRef.current  = trialIndex;   }, [trialIndex]);
  useEffect(() => { currentTrialRef.current = currentTrial; }, [currentTrial]);

  useEffect(() => () => stopTimer(), []);

  // ── Timer ────────────────────────────────────────────────────────────────

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleTimeout = useCallback(() => {
    stopTimer();
    const trial = currentTrialRef.current;
    if (!trial) return;

    const result: TrialResult = {
      correct: false,
      responseTime: GAME_CONFIG.timeLimit * 1000,
      targetHue: trial.targetHue,
      targetFamily: trial.targetFamily,
      distractorHues: trial.options
        .filter(o => !o.isTarget)
        .map(o => o.hue),
      selectedHue: null,
      timeout: true,
    };

    const updated = [...resultsRef.current, result];
    setResults(updated);
    resultsRef.current = updated;

    setFeedbackState('wrong');
    setTimeout(() => advanceOrFinish(updated), 700);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startTimer = () => {
    stopTimer();
    setTimeLeft(GAME_CONFIG.timeLimit);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          stopTimer();
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  // ── Game flow ────────────────────────────────────────────────────────────

  const loadTrial = (index: number) => {
    const trial = generateTrial(index);
    setCurrentTrial(trial);
    setSelectedOption(null);
    setFeedbackState('idle');
    trialStartRef.current = Date.now();
    startTimer();
  };

  const startGame = () => {
    setResults([]);
    setTrialIndex(0);
    gameStartRef.current = Date.now();
    setGamePhase('playing');
    setTimeout(() => loadTrial(0), 50);
  };

  const advanceOrFinish = (finalResults: TrialResult[]) => {
    const nextIndex = trialIndexRef.current + 1;
    if (nextIndex >= GAME_CONFIG.totalTrials) {
      finishGame(finalResults);
    } else {
      setTrialIndex(nextIndex);
      trialIndexRef.current = nextIndex;
      setTimeout(() => loadTrial(nextIndex), 300);
    }
  };

  const handleOptionClick = (option: ColorOption, optionIndex: number) => {
    if (feedbackState !== 'idle') return;
    stopTimer();

    const elapsed = Date.now() - trialStartRef.current;
    const trial   = currentTrialRef.current!;

    setSelectedOption(optionIndex);
    const isCorrect = option.isTarget;
    setFeedbackState(isCorrect ? 'correct' : 'wrong');

    const result: TrialResult = {
      correct: isCorrect,
      responseTime: elapsed,
      targetHue: trial.targetHue,
      targetFamily: trial.targetFamily,
      distractorHues: trial.options.filter(o => !o.isTarget).map(o => o.hue),
      selectedHue: option.hue,
      timeout: false,
    };

    const updated = [...resultsRef.current, result];
    setResults(updated);
    resultsRef.current = updated;

    setTimeout(() => advanceOrFinish(updated), 700);
  };

  const finishGame = (finalResults: TrialResult[]) => {
    setGamePhase('finished');
    stopTimer();

    const correct = finalResults.filter(r => r.correct).length;

    // Errors by color family
    const errorsByFamily: Record<string, number> = {};
    for (const r of finalResults) {
      if (!r.correct) {
        errorsByFamily[r.targetFamily] = (errorsByFamily[r.targetFamily] ?? 0) + 1;
      }
    }

    onGameComplete({
      numErrors: finalResults.length - correct,
      duration: Date.now() - gameStartRef.current,
      detail: [
        {
          gameType: 'colorDiscrimination',
          totalAnswers: finalResults.length,
          correctAnswers: correct,
          accuracy: correct / finalResults.length,
          averageResponseTime:
            finalResults.reduce((a, r) => a + r.responseTime, 0) / finalResults.length,
          errorsByFamily,
          detailedResults: finalResults.map((r, i) => ({
            trialNumber:  i + 1,
            stimulus:     { targetHue: r.targetHue, targetFamily: r.targetFamily, distractorHues: r.distractorHues },
            response:     r.selectedHue !== null ? String(r.selectedHue) : null,
            correct:      r.correct,
            responseTime: r.responseTime,
          })),
        }
      ],
    });
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const timerVariant = timeLeft <= 3 ? 'red' : timeLeft <= 5 ? 'yellow' : 'blue';
  const progressPct  = (trialIndex / GAME_CONFIG.totalTrials) * 100;

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Instrucciones
  // ──────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">
            Discriminación de Color
          </h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Verás un color modelo y cuatro opciones muy parecidas.
            Tienes que encontrar cuál de las cuatro es <strong className="text-text-main">exactamente igual</strong> al modelo.
            ¡Presta mucha atención a los tonos!
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-44">
            <Eye className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Objetivo
            </span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Selecciona el tono igual al modelo
            </span>
          </Card>

          <Card className="items-center text-center min-w-44">
            <Palette className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Dificultad
            </span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Los tonos se van pareciendo más con cada ronda
            </span>
          </Card>
        </div>

        <div className="flex items-start gap-2.5 bg-bg-app border border-border-line rounded-md px-4 py-3 max-w-md text-sm text-text-body font-sans">
          <Lightbulb className="w-5 h-5 shrink-0 mt-0.5 text-brand-primary" />
          <span>
            Tienes <strong>{GAME_CONFIG.timeLimit} segundos</strong> por pregunta.
            Observa bien el color modelo y luego elige la opción idéntica entre las 4 que aparecen.
          </span>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar
        </Button>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Fin
  // ──────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'finished') {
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

  // ──────────────────────────────────────────────────────────────────────────
  // RENDER: Jugando
  // ──────────────────────────────────────────────────────────────────────────

  if (!currentTrial) return null;

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header bar */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <Badge
          label={`Pregunta ${trialIndex + 1} / ${GAME_CONFIG.totalTrials}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <Badge
          label={`${timeLeft}s`}
          variant={timerVariant}
          withDot={false}
          className="h-7 px-3 text-sm font-semibold tabular-nums"
        />
      </div>

      {/* Timer progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / GAME_CONFIG.timeLimit) * 100}%` }}
        />
      </div>

      {/* Instruction */}
      <p className="text-center text-sm text-text-body font-sans">
        ¿Cuál de estas opciones tiene el mismo tono que el modelo?
      </p>

      {/* Model swatch */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs text-text-muted uppercase tracking-widest font-sans font-medium">
          Modelo
        </span>
        <div
          className="w-20 h-20 rounded-xl shadow-md border-2 border-border-line"
          style={{
            backgroundColor: hsl(
              currentTrial.targetHue,
              currentTrial.options.find(o => o.isTarget)!.saturation,
              currentTrial.options.find(o => o.isTarget)!.lightness
            ),
          }}
        />
      </div>

      {/* Options grid */}
      <div className="grid grid-cols-2 gap-3 mt-1 max-w-64 mx-auto w-full">
        {currentTrial.options.map((option, idx) => {
          const isSelected = selectedOption === idx;
          const showCorrect = feedbackState !== 'idle' && option.isTarget;
          const showWrong   = feedbackState !== 'idle' && isSelected && !option.isTarget;

          let ringClass = 'border-2 border-border-line hover:border-brand-primary hover:scale-105';
          if (showCorrect) ringClass = 'border-4 border-state-success scale-105';
          if (showWrong)   ringClass = 'border-4 border-state-error scale-95 opacity-70';

          return (
            <button
              key={idx}
              onClick={() => handleOptionClick(option, idx)}
              disabled={feedbackState !== 'idle'}
              className={[
                'relative w-full rounded-xl cursor-pointer',
                'transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-brand-primary disabled:cursor-default',
                ringClass,
              ].join(' ')}
              style={{ aspectRatio: '1', backgroundColor: hsl(option.hue, option.saturation, option.lightness) }}
            >
              {showCorrect && (
                <span className="absolute inset-0 flex items-center justify-center text-white">
                  <Check className="w-10 h-10 drop-shadow-md" />
                </span>
              )}
              {showWrong && (
                <span className="absolute inset-0 flex items-center justify-center text-white opacity-80">
                  <X className="w-10 h-10 drop-shadow-md" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Progress bar (trial completion) */}
      <div className="mt-2">
        <div className="flex justify-between text-xs text-text-muted font-sans mb-1">
          <span>Progreso</span>
          <span>{trialIndex} / {GAME_CONFIG.totalTrials}</span>
        </div>
        <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};

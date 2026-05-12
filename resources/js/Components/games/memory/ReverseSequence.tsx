import React, { useState, useRef, useCallback, useEffect } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Tag } from '../../ui/Tag';
import { Brain, RotateCcw, Timer as TimerIcon, Trophy } from 'lucide-react';
import { ReverseSequenceResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

type GamePhase = 'instructions' | 'countdown' | 'showing' | 'responding' | 'feedback' | 'finished';

interface RoundResult {
  trialNumber: number;
  stimulus: string;
  response: string;
  correct: boolean;
  responseTime: number;
  type: 'positions';
  round: number;
  errorType?: string;
  maxLengthAchieved: number;
  orderErrors: number;
  sequenceType: 'positions';
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    incorrectAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    fastestResponse: number;
    slowestResponse: number;
  };
  detailedResults: RoundResult[];
}

interface ReverseSequenceProps {
onGameComplete: (result: ReverseSequenceResult) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_CONFIG = {
  initialSequenceLength: 3,
  maxSequenceLength:     9,
  sequencesPerLevel:     3,
  displaySpeed:          600,
  interSequenceDelay:    300,
  totalGameTime:         180,
};

// ─── Component ────────────────────────────────────────────────────────────────

export const ReverseSequence: React.FC<ReverseSequenceProps> = ({ onGameComplete }) => {
  const [gamePhase, setGamePhase]                   = useState<GamePhase>('instructions');
  const [currentSequence, setCurrentSequence]       = useState<number[]>([]);
  const [userSequence, setUserSequence]             = useState<number[]>([]);
  const [currentSequenceLength, setCurrentSequenceLength] = useState(GAME_CONFIG.initialSequenceLength);
  const [countdown, setCountdown]                   = useState(3);
  const [showingIndex, setShowingIndex]             = useState(-1);
  const [activeButton, setActiveButton]             = useState<number | null>(null);
  const [isCorrect, setIsCorrect]                   = useState<boolean | null>(null);
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [maxLengthAchieved, setMaxLengthAchieved]   = useState(GAME_CONFIG.initialSequenceLength);
  const [orderErrors, setOrderErrors]               = useState(0);
  const [totalAttempts, setTotalAttempts]           = useState(0);
  const [timeLeft, setTimeLeft]                     = useState(GAME_CONFIG.totalGameTime);
  const [results, setResults]                       = useState<RoundResult[]>([]);

  const sequenceStartTimeRef    = useRef<number | null>(null);
  const timerRef                = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentSequenceLengthRef= useRef(currentSequenceLength);
  const consecutiveCorrectRef   = useRef(consecutiveCorrect);
  const maxLengthAchievedRef    = useRef(maxLengthAchieved);
  const orderErrorsRef          = useRef(orderErrors);
  const totalAttemptsRef        = useRef(totalAttempts);
  const resultsRef              = useRef(results);
  const gameStartRef            = useRef<number>(0);

  useEffect(() => { currentSequenceLengthRef.current = currentSequenceLength; }, [currentSequenceLength]);
  useEffect(() => { consecutiveCorrectRef.current    = consecutiveCorrect;    }, [consecutiveCorrect]);
  useEffect(() => { maxLengthAchievedRef.current     = maxLengthAchieved;     }, [maxLengthAchieved]);
  useEffect(() => { orderErrorsRef.current           = orderErrors;           }, [orderErrors]);
  useEffect(() => { totalAttemptsRef.current         = totalAttempts;         }, [totalAttempts]);
  useEffect(() => { resultsRef.current               = results;               }, [results]);

  useEffect(() => () => stopTimer(), []);

  // ── Timer ──────────────────────────────────────────────────────────────────

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startTimer = (seconds: number) => {
    stopTimer();
    setTimeLeft(seconds);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          stopTimer();
          finishGame();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  // ── Sequence helpers ───────────────────────────────────────────────────────

  const generateSequence = (length: number): number[] =>
    Array.from({ length }, () => Math.floor(Math.random() * 9));

  const showSequence = async (sequence: number[]): Promise<void> => {
    sequenceStartTimeRef.current = Date.now();
    for (let i = 0; i < sequence.length; i++) {
      setShowingIndex(i);
      setActiveButton(sequence[i]);
      await new Promise(r => setTimeout(r, GAME_CONFIG.displaySpeed));
      setActiveButton(null);
      await new Promise(r => setTimeout(r, GAME_CONFIG.interSequenceDelay));
    }
    setShowingIndex(-1);
    setGamePhase('responding');
  };

  // ── Game flow ──────────────────────────────────────────────────────────────

  const startNewSequence = (lengthOverride?: number): void => {
    const length = lengthOverride ?? currentSequenceLengthRef.current;
    const newSeq = generateSequence(length);
    setCurrentSequence(newSeq);
    setUserSequence([]);
    setIsCorrect(null);
    setGamePhase('showing');
    setShowingIndex(-1);
    setTotalAttempts(prev => prev + 1);
    setTimeout(() => showSequence(newSeq), 1000);
  };

  const startGame = (): void => {
    setGamePhase('countdown');
    setResults([]);
    setCurrentSequenceLength(GAME_CONFIG.initialSequenceLength);
    setConsecutiveCorrect(0);
    setMaxLengthAchieved(GAME_CONFIG.initialSequenceLength);
    setOrderErrors(0);
    setTotalAttempts(0);
    gameStartRef.current = Date.now();

    let count = 3;
    setCountdown(count);
    const interval = setInterval(() => {
      count--;
      setCountdown(count);
      if (count === 0) {
        clearInterval(interval);
        startTimer(GAME_CONFIG.totalGameTime);
        startNewSequence(GAME_CONFIG.initialSequenceLength);
      }
    }, 1000);
  };

  const handleButtonClick = (value: number): void => {
    if (gamePhase !== 'responding') return;

    const newUserSeq = [...userSequence, value];
    setUserSequence(newUserSeq);
    setActiveButton(value);
    setTimeout(() => setActiveButton(null), 200);

    if (newUserSeq.length === currentSequence.length) {
      checkSequence(newUserSeq);
    }
  };

  const checkSequence = (userSeq: number[]): void => {
    const responseTime    = Date.now() - (sequenceStartTimeRef.current ?? Date.now());
    const reversedOriginal= [...currentSequence].reverse();
    const correct         = userSeq.every((val, idx) => val === reversedOriginal[idx]);

    setIsCorrect(correct);
    setGamePhase('feedback');

    const newResult: Omit<RoundResult, 'maxLengthAchieved' | 'orderErrors'> = {
      trialNumber:   totalAttemptsRef.current,
      stimulus:      currentSequence.join(','),
      response:      userSeq.join(','),
      correct,
      responseTime,
      type:          'positions',
      round:         currentSequenceLengthRef.current,
      errorType:     !correct ? 'order_error' : undefined,
      sequenceType:  'positions',
    };

    if (!correct) setOrderErrors(prev => prev + 1);

    setTimeout(() => {
      if (correct) {
        handleCorrectSequence(newResult);
      } else {
        handleIncorrectSequence(newResult);
      }
    }, 1500);
  };

  const handleCorrectSequence = (partialResult: Omit<RoundResult, 'maxLengthAchieved' | 'orderErrors'>): void => {
    const newConsecutive = consecutiveCorrectRef.current + 1;
    setConsecutiveCorrect(newConsecutive);

    let newLength = currentSequenceLengthRef.current;

    if (newConsecutive >= GAME_CONFIG.sequencesPerLevel) {
      newLength = currentSequenceLengthRef.current + 1;
      setCurrentSequenceLength(newLength);
      setConsecutiveCorrect(0);

      if (newLength > maxLengthAchievedRef.current) {
        setMaxLengthAchieved(newLength);
        maxLengthAchievedRef.current = newLength;
      }

      if (newLength > GAME_CONFIG.maxSequenceLength) {
        commitResultAndFinish(partialResult);
        return;
      }
    }

    commitResult(partialResult, () => startNewSequence(newLength));
  };

  const handleIncorrectSequence = (partialResult: Omit<RoundResult, 'maxLengthAchieved' | 'orderErrors'>): void => {
    const prevConsecutive = consecutiveCorrectRef.current;
    setConsecutiveCorrect(0);

    let newLength = currentSequenceLengthRef.current;
    if (prevConsecutive === 0) {
      // segunda oportunidad en el mismo nivel
    } else {
      newLength = Math.max(GAME_CONFIG.initialSequenceLength, currentSequenceLengthRef.current - 1);
      setCurrentSequenceLength(newLength);
    }

    commitResult(partialResult, () => startNewSequence(newLength));
  };

  const commitResult = (
    partialResult: Omit<RoundResult, 'maxLengthAchieved' | 'orderErrors'>,
    after: () => void
  ) => {
    setResults(prev => {
      const full: RoundResult = {
        ...partialResult,
        maxLengthAchieved: maxLengthAchievedRef.current,
        orderErrors:       orderErrorsRef.current,
      };
      resultsRef.current = [...prev, full];
      return resultsRef.current;
    });
    after();
  };

  const commitResultAndFinish = (partialResult: Omit<RoundResult, 'maxLengthAchieved' | 'orderErrors'>) => {
    setResults(prev => {
      const full: RoundResult = {
        ...partialResult,
        maxLengthAchieved: maxLengthAchievedRef.current,
        orderErrors:       orderErrorsRef.current,
      };
      const updated = [...prev, full];
      resultsRef.current = updated;
      finishGame(updated);
      return updated;
    });
  };

  const finishGame = useCallback((finalResults?: RoundResult[]): void => {
    stopTimer();
    setGamePhase('finished');

    const res = finalResults ?? resultsRef.current;
    const correctResults  = res.filter(r => r.correct);
    const responseTimes   = res.map(r => r.responseTime).filter(Boolean);
    const avgResponseTime = responseTimes.length
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;

    onGameComplete({
      numErrors: res.length - correctResults.length,
      duration: Date.now() - gameStartRef.current,
      detail: [
        {
          gameType: 'reverse-sequence-memory',
          totalAnswers:        res.length,
          correctAnswers:      correctResults.length,
          incorrectAnswers:    res.length - correctResults.length,
          accuracy:            res.length > 0 ? (correctResults.length / res.length) * 100 : 0,
          averageResponseTime: avgResponseTime,
          fastestResponse:     responseTimes.length ? Math.min(...responseTimes) : 0,
          slowestResponse:     responseTimes.length ? Math.max(...responseTimes) : 0,
          detailedResults: res,
        }
      ],
    });
  }, [onGameComplete]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived ───────────────────────────────────────────────────────────────

  const timerVariant  = timeLeft <= 15 ? 'red' : timeLeft <= 40 ? 'yellow' : 'blue';
  const accuracy      = results.length > 0
    ? Math.round((results.filter(r => r.correct).length / results.length) * 100)
    : 0;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Instrucciones
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Reverse Sequence Memory</h2>
          <p className="text-text-body text-sm font-sans">
            Observa la secuencia y repítela en <strong>ORDEN INVERSO</strong>. Pon atención y utiliza tu memoria de trabajo.
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-40">
            <Brain className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Memoria de trabajo</span>
            <span className="text-sm font-semibold text-brand-primary font-sans">Evaluación</span>
          </Card>
          <Card className="items-center text-center min-w-40">
            <RotateCcw className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Secuencia inversa</span>
            <span className="text-sm font-semibold text-brand-primary font-sans">Control ejecutivo</span>
          </Card>
          <Card className="items-center text-center min-w-40">
            <TimerIcon className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Duración</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{GAME_CONFIG.totalGameTime}s</span>
          </Card>
        </div>

        {/* How to play */}
        <Card className="w-full max-w-md gap-3">
          <span className="text-sm font-semibold text-text-main font-sans">📋 Cómo jugar</span>
          <ul className="flex flex-col gap-2 w-full">
            {[
              'Observa atentamente la secuencia de posiciones iluminadas en la cuadrícula.',
              'Cuando termine, repite la secuencia en ORDEN INVERSO.',
              'La dificultad aumentará progresivamente con cada nivel.',
            ].map((text, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-text-body font-sans bg-bg-app rounded-md px-3 py-2"
              >
                <span className="text-brand-primary font-bold shrink-0">{i + 1}.</span>
                <span dangerouslySetInnerHTML={{ __html: text.replace('ORDEN INVERSO', '<strong>ORDEN INVERSO</strong>') }} />
              </li>
            ))}
          </ul>
        </Card>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Countdown
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'countdown') {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-4">
        <span className="text-8xl font-bold text-brand-primary font-sans tabular-nums animate-pulse">
          {countdown}
        </span>
        <p className="text-text-muted text-lg font-sans">Prepárate para memorizar…</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Fin
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-6 min-h-96 p-6">
        <Trophy className="w-12 h-12 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">🎉 ¡Juego completado!</h2>
        <Card className="w-full max-w-sm gap-3">
          {[
            { icon: '🏆', label: 'Longitud máxima', value: String(maxLengthAchieved) },
            { icon: '✓',  label: 'Precisión',       value: `${accuracy}%` },
            { icon: '📊', label: 'Total intentos',  value: String(totalAttempts) },
          ].map(({ icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 bg-bg-app rounded-md px-3 py-2.5 w-full">
              <span className="text-xl">{icon}</span>
              <span className="text-sm text-text-body font-sans flex-1">{label}</span>
              <span className="text-sm font-bold text-text-main font-sans">{value}</span>
            </div>
          ))}
        </Card>
        <p className="text-text-muted text-sm font-sans italic">Procesando resultados detallados…</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Jugando (showing / responding / feedback)
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header bar */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge
            label={`Nivel ${currentSequenceLength}`}
            variant="blue"
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
          <Badge
            label={`${consecutiveCorrect} / ${GAME_CONFIG.sequencesPerLevel}`}
            variant="gray"
            withDot={false}
            className="h-7 px-3 text-sm"
          />
        </div>
        <Badge
          label={`⏱ ${timeLeft}s`}
          variant={timerVariant}
          withDot={false}
          className="h-7 px-3 text-sm font-semibold tabular-nums"
        />
      </div>

      {/* Timer progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / GAME_CONFIG.totalGameTime) * 100}%` }}
        />
      </div>

      {/* Status */}
      <div
        className={[
          'text-center py-3 px-4 rounded-lg text-sm font-semibold font-sans transition-colors duration-200',
          gamePhase === 'feedback' && isCorrect  ? 'bg-state-success-subtle text-state-success' :
          gamePhase === 'feedback' && !isCorrect ? 'bg-state-error-subtle text-state-error'     :
                                                   'bg-bg-app text-text-body',
        ].join(' ')}
      >
        {gamePhase === 'showing'   && `👀 Observa la secuencia (${showingIndex + 1}/${currentSequence.length})`}
        {gamePhase === 'responding'&& `🔄 Repite en ORDEN INVERSO (${userSequence.length}/${currentSequence.length})`}
        {gamePhase === 'feedback'  && (isCorrect ? '✅ ¡Correcto!' : '❌ Incorrecto')}
      </div>

      {/* 3×3 grid */}
      <div className="flex justify-center">
        <div
          className="grid gap-3 p-5 rounded-2xl"
          style={{
            gridTemplateColumns: 'repeat(3, 1fr)',
            gridTemplateRows:    'repeat(3, 1fr)',
            background: '#1e293b',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          }}
        >
          {Array.from({ length: 9 }).map((_, idx) => {
            const isActive = activeButton === idx;
            return (
              <button
                key={idx}
                onClick={() => handleButtonClick(idx)}
                disabled={gamePhase !== 'responding'}
                className={[
                  'w-20 h-20 rounded-lg border-2 flex items-center justify-center',
                  'transition-all duration-150 focus:outline-none',
                  'disabled:cursor-not-allowed',
                  isActive
                    ? 'border-brand-primary bg-brand-primary/20'
                    : gamePhase === 'responding'
                    ? 'border-slate-600 bg-slate-700 hover:border-brand-primary/60 hover:bg-slate-600 cursor-pointer'
                    : 'border-slate-600 bg-slate-700 opacity-60',
                ].join(' ')}
              >
                <div
                  className={[
                    'rounded-full transition-all duration-150',
                    isActive
                      ? 'w-8 h-8 bg-brand-primary shadow-[0_0_20px_#5d44a6]'
                      : 'w-4 h-4 bg-slate-500',
                  ].join(' ')}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* User progress tags */}
      {gamePhase === 'responding' && userSequence.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-text-muted font-sans">Tu respuesta inversa:</span>
          <div className="flex gap-1.5 flex-wrap">
            {userSequence.map((val, i) => (
              <Tag
                key={i}
                label={`Pos ${val + 1}`}
                theme="brand"
              />
            ))}
          </div>
        </div>
      )}

      {/* Stats bar */}
      <Card className="flex-row justify-around w-full py-3 gap-0">
        {[
          { label: 'Máximo alcanzado', value: maxLengthAchieved },
          { label: 'Errores de orden', value: orderErrors },
          { label: 'Intentos',         value: totalAttempts },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col items-center gap-0.5">
            <span className="text-xs text-text-muted font-sans">{label}</span>
            <span className="text-xl font-bold text-text-main font-sans tabular-nums">{value}</span>
          </div>
        ))}
      </Card>
    </div>
  );
};

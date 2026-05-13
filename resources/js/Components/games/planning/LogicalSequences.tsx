import React, { useState, useCallback, useRef, useEffect } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Tag } from '../../ui/Tag';
import { Target, Timer as TimerIcon, Repeat, RefreshCw, ChevronRight, PartyPopper } from 'lucide-react';
import { LogicalSequencesResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

type SequenceType = 'simple' | 'double';
type FeedbackState = 'idle' | 'correct' | 'wrong';

interface Sequence {
  id: string;
  pattern: (number | string)[];
  correctAnswer: number | string;
  type: SequenceType;
  ruleDescription: string;
}

interface RoundResult {
  correct: boolean;
  responseTime: number;
  response: number | null;
  correctAnswer: number | string | undefined;
  sequenceType: SequenceType | undefined;
  attemptsBeforeSuccess: number;
  wrongAnswers: (number | string)[];
  timeout: boolean;
  abandoned: boolean;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    simpleRuleErrors: number;
    doubleRuleErrors: number;
    averageAttemptsPerRound: number;
    abandonCount: number;
  };
  detailedResults: RoundResult[];
}

interface LogicalSequencesProps {
onGameComplete: (result: LogicalSequencesResult) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_CONFIG = {
  totalRounds: 8,
  timePerRound: 40,
  maxAttemptsPerRound: 3,
};

// ─── Sequence generator ───────────────────────────────────────────────────────

const generateSequence = (round: number): Sequence => {
  if (round < 2) {
    const start = Math.floor(Math.random() * 10) + 1;
    const increment = Math.floor(Math.random() * 2) + 1;
    return {
      id: crypto.randomUUID(),
      pattern: [start, start + increment, start + increment * 2],
      correctAnswer: start + increment * 3,
      type: 'simple',
      ruleDescription: `Sumar ${increment}`,
    };
  }
  if (round < 4) {
    const start = Math.floor(Math.random() * 20) + 10;
    const change = Math.floor(Math.random() * 3) + 2;
    const isAddition = Math.random() > 0.5;
    return {
      id: crypto.randomUUID(),
      pattern: [
        start,
        isAddition ? start + change : start - change,
        isAddition ? start + change * 2 : start - change * 2,
      ],
      correctAnswer: isAddition ? start + change * 3 : start - change * 3,
      type: 'simple',
      ruleDescription: isAddition ? `Sumar ${change}` : `Restar ${change}`,
    };
  }
  if (round < 6) {
    const start = Math.floor(Math.random() * 5) + 2;
    return {
      id: crypto.randomUUID(),
      pattern: [start, start * 2, start * 4],
      correctAnswer: start * 8,
      type: 'simple',
      ruleDescription: 'Multiplicar por 2',
    };
  }
  if (round < 7) {
    const start = Math.floor(Math.random() * 5) + 2;
    return {
      id: crypto.randomUUID(),
      pattern: [start, start + 2, (start + 2) * 2],
      correctAnswer: ((start + 2) * 2) + 2,
      type: 'double',
      ruleDescription: 'Suma 2 y multiplica por 2 (alternan)',
    };
  }
  const start = Math.floor(Math.random() * 3) + 1;
  return {
    id: crypto.randomUUID(),
    pattern: [start, start + 3, (start + 3) * 3, (start + 3) * 3 + 3],
    correctAnswer: ((start + 3) * 3 + 3) * 3,
    type: 'double',
    ruleDescription: '+3 y ×3 (alternan)',
  };
};

// ─── Component ────────────────────────────────────────────────────────────────

export const LogicalSequences: React.FC<LogicalSequencesProps> = ({ onGameComplete }) => {
  const [gamePhase, setGamePhase]           = useState<'instructions' | 'playing' | 'finished'>('instructions');
  const [currentRound, setCurrentRound]     = useState(0);
  const [results, setResults]               = useState<RoundResult[]>([]);
  const [currentSequence, setCurrentSequence] = useState<Sequence | null>(null);
  const [userAnswer, setUserAnswer]         = useState('');
  const [roundStartTime, setRoundStartTime] = useState<number | null>(null);
  const [attempts, setAttempts]             = useState(0);
  const [feedback, setFeedback]             = useState<FeedbackState>('idle');
  const [wrongAnswers, setWrongAnswers]     = useState<(number | string)[]>([]);
  const [abandoned, setAbandoned]           = useState(false);
  const [timeLeft, setTimeLeft]             = useState(GAME_CONFIG.timePerRound);

  // Refs para callbacks sin closures stale
  const currentSequenceRef = useRef(currentSequence);
  const attemptsRef        = useRef(attempts);
  const wrongAnswersRef    = useRef(wrongAnswers);
  const currentRoundRef    = useRef(currentRound);
  const resultsRef         = useRef(results);
  const timerRef           = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameStartRef       = useRef<number>(0);

  useEffect(() => { currentSequenceRef.current = currentSequence; }, [currentSequence]);
  useEffect(() => { attemptsRef.current        = attempts;        }, [attempts]);
  useEffect(() => { wrongAnswersRef.current    = wrongAnswers;    }, [wrongAnswers]);
  useEffect(() => { currentRoundRef.current    = currentRound;    }, [currentRound]);
  useEffect(() => { resultsRef.current         = results;         }, [results]);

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
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  useEffect(() => () => stopTimer(), []);

  // ── Game flow ──────────────────────────────────────────────────────────────

  const startNewRound = (round: number) => {
    const seq = generateSequence(round);
    setCurrentSequence(seq);
    setUserAnswer('');
    setAttempts(0);
    setFeedback('idle');
    setWrongAnswers([]);
    setAbandoned(false);
    setRoundStartTime(Date.now());
    startTimer(GAME_CONFIG.timePerRound);
  };

  const startGame = () => {
    setCurrentRound(0);
    setResults([]);
    gameStartRef.current = Date.now();
    setGamePhase('playing');
    startNewRound(0);
  };

  const addResultAndProceed = (result: RoundResult, round: number) => {
    setResults(prev => {
      const updated = [...prev, result];
      resultsRef.current = updated;

      if (round + 1 >= GAME_CONFIG.totalRounds) {
        finishGame(updated);
      } else {
        const nextRound = round + 1;
        setCurrentRound(nextRound);
        setTimeout(() => startNewRound(nextRound), 500);
      }

      return updated;
    });
  };

  const handleTimeout = useCallback(() => {
    addResultAndProceed(
      {
        correct: false,
        responseTime: GAME_CONFIG.timePerRound * 1000,
        response: null,
        correctAnswer: currentSequenceRef.current?.correctAnswer,
        sequenceType: currentSequenceRef.current?.type,
        attemptsBeforeSuccess: attemptsRef.current,
        wrongAnswers: wrongAnswersRef.current,
        timeout: true,
        abandoned: true,
      },
      currentRoundRef.current
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submitAnswer = () => {
    if (!currentSequence || !userAnswer) return;

    const responseTime = Date.now() - (roundStartTime ?? Date.now());
    const newAttempts  = attempts + 1;
    setAttempts(newAttempts);

    const isCorrect = Number(userAnswer) === Number(currentSequence.correctAnswer);

    if (isCorrect) {
      setFeedback('correct');
      stopTimer();
      addResultAndProceed(
        {
          correct: true,
          responseTime,
          response: Number(userAnswer),
          correctAnswer: currentSequence.correctAnswer,
          sequenceType: currentSequence.type,
          attemptsBeforeSuccess: newAttempts,
          wrongAnswers,
          timeout: false,
          abandoned: false,
        },
        currentRound
      );
    } else {
      setFeedback('wrong');
      setWrongAnswers(prev => [...prev, Number(userAnswer)]);
      setUserAnswer('');
      setTimeout(() => setFeedback('idle'), 700);

      if (newAttempts >= GAME_CONFIG.maxAttemptsPerRound) {
        setTimeout(() => handleAbandon(responseTime, newAttempts), 800);
      }
    }
  };

  const handleAbandon = (responseTime?: number, currentAttempts?: number) => {
    if (!currentSequence) return;
    stopTimer();
    setAbandoned(true);
    setFeedback('idle');
    const rt  = responseTime  ?? (Date.now() - (roundStartTime ?? Date.now()));
    const att = currentAttempts ?? attempts;
    addResultAndProceed(
      {
        correct: false,
        responseTime: rt,
        response: null,
        correctAnswer: currentSequence.correctAnswer,
        sequenceType: currentSequence.type,
        attemptsBeforeSuccess: att,
        wrongAnswers,
        timeout: false,
        abandoned: true,
      },
      currentRound
    );
  };

  const finishGame = (finalResults: RoundResult[]) => {
    setGamePhase('finished');
    stopTimer();

    const correctAnswers     = finalResults.filter(r => r.correct).length;
    const avgResponseTime    = finalResults.reduce((a, r) => a + (r.responseTime ?? 0), 0) / (finalResults.length || 1);
    const simpleRuleErrors   = finalResults.filter(r => !r.correct && r.sequenceType === 'simple').length;
    const doubleRuleErrors   = finalResults.filter(r => !r.correct && r.sequenceType === 'double').length;
    const avgAttempts        = finalResults.reduce((a, r) => a + (r.attemptsBeforeSuccess ?? 0), 0) / (finalResults.length || 1);
    const abandonCount       = finalResults.filter(r => r.abandoned).length;

    onGameComplete({
      numErrors: finalResults.length - correctAnswers,
      duration: Date.now() - gameStartRef.current,
      detail: [
        {
          gameType: 'logical_sequences',
          totalAnswers:            finalResults.length,
          correctAnswers,
          accuracy:                Math.round((correctAnswers / (finalResults.length || 1)) * 100),
          averageResponseTime:     avgResponseTime,
          simpleRuleErrors,
          doubleRuleErrors,
          averageAttemptsPerRound: avgAttempts,
          abandonCount,
          detailedResults: finalResults.map((r, i) => ({
            trialNumber: i + 1,
            stimulus:    r.correctAnswer,
            response:    r.response,
            correct:     r.correct,
            responseTime: r.responseTime ?? 0,
            attempts:    r.attemptsBeforeSuccess,
            abandoned:   r.abandoned,
          })),
        }
      ],
    });
  };

  // ── Derived state ─────────────────────────────────────────────────────────

  const attemptsLeft   = GAME_CONFIG.maxAttemptsPerRound - attempts;
  const timerVariant   = timeLeft <= 10 ? 'red' : timeLeft <= 20 ? 'yellow' : 'blue';
  const timerPct       = (timeLeft / GAME_CONFIG.timePerRound) * 100;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Instrucciones
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Secuencias Lógicas</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Verás una serie de números con un patrón oculto.
            Descubre la regla y escribe el número que viene a continuación.
            ¡Tienes varios intentos por pregunta!
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-40">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Total de rondas
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{GAME_CONFIG.totalRounds}</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <TimerIcon className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo por ronda
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{GAME_CONFIG.timePerRound}s</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Intentos por ronda
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{GAME_CONFIG.maxAttemptsPerRound}</span>
          </Card>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Fin
  // ─────────────────────────────────────────────────────────────────────────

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

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Jugando
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header bar */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <Badge
          label={`Ronda ${currentRound + 1} / ${GAME_CONFIG.totalRounds}`}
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

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Sequence display */}
      {currentSequence && (
        <Card
          className={[
            'w-full items-center justify-center py-6 transition-all duration-200',
            feedback === 'correct' ? 'outline outline-2 outline-state-success bg-state-success-subtle' : '',
            feedback === 'wrong'   ? 'outline outline-2 outline-state-error   bg-state-error-subtle'   : '',
          ].join(' ')}
        >
          <div
            className={[
              'flex items-center justify-center flex-wrap gap-3',
              feedback === 'wrong' ? 'animate-[shake_0.35s_ease]' : '',
            ].join(' ')}
            style={feedback === 'wrong' ? { animation: 'shake 0.35s ease' } : {}}
          >
            {currentSequence.pattern.map((item, i) => (
              <span
                key={i}
                className="flex items-center justify-center min-w-14 px-3 py-2 rounded-lg border-2 border-border-line bg-bg-app text-2xl font-bold text-text-main font-sans tabular-nums"
              >
                {item}
              </span>
            ))}
            {/* Unknown slot */}
            <span className="flex items-center justify-center min-w-14 px-3 py-2 rounded-lg border-2 border-dashed border-brand-primary bg-brand-surface text-2xl font-bold text-brand-primary font-sans animate-pulse">
              ?
            </span>
          </div>
        </Card>
      )}

      {/* Wrong answers trail */}
      {wrongAnswers.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-text-muted font-sans">Intentos fallidos:</span>
          {wrongAnswers.map((ans, i) => (
            <Tag
              key={i}
              label={String(ans)}
              theme="neutral"
              className="line-through opacity-70 text-state-error"
            />
          ))}
        </div>
      )}

      {/* Attempts indicator */}
      <div className="flex items-center gap-2">
        {Array.from({ length: GAME_CONFIG.maxAttemptsPerRound }).map((_, i) => {
          const isUsed    = i < attempts;
          const isCorrect = feedback === 'correct' && i === attempts - 1;
          return (
            <span
              key={i}
              className={[
                'w-3 h-3 rounded-full transition-all duration-200',
                isCorrect ? 'bg-state-success scale-110' :
                isUsed    ? 'bg-state-error scale-90'    :
                            'bg-border-line',
              ].join(' ')}
            />
          );
        })}
        <span className="text-xs text-text-muted font-sans ml-1">
          {attemptsLeft > 0
            ? `${attemptsLeft} intento${attemptsLeft !== 1 ? 's' : ''} restante${attemptsLeft !== 1 ? 's' : ''}`
            : 'Sin intentos'}
        </span>
      </div>

      {/* Input row */}
      {!abandoned && attemptsLeft > 0 && feedback !== 'correct' && (
        <div className="flex gap-3 items-stretch">
          <input
            type="number"
            value={userAnswer}
            onChange={e => setUserAnswer(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && userAnswer && submitAnswer()}
            autoFocus
            placeholder="Tu respuesta"
            className={[
              'flex-1 px-4 py-2.5 rounded-md border-2 bg-bg-card text-text-main font-sans text-lg font-bold tabular-nums',
              'outline-none transition-all duration-150',
              'focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20',
              feedback === 'wrong'
                ? 'border-state-error ring-2 ring-state-error/20'
                : 'border-border-line',
            ].join(' ')}
          />
          <Button
            onClick={submitAnswer}
            disabled={!userAnswer}
            icon={<ChevronRight className="w-4 h-4" />}
            iconPosition="right"
            className="shrink-0"
          >
            Comprobar
          </Button>
        </div>
      )}

      {/* Abandon / skip */}
      {!abandoned && attemptsLeft > 0 && feedback !== 'correct' && (
        <div className="flex justify-end">
          <button
            onClick={() => handleAbandon()}
            className="text-sm text-text-muted hover:text-text-body font-sans font-medium px-2 py-1 rounded hover:bg-bg-app transition-colors"
          >
            No sé, pasar →
          </button>
        </div>
      )}

      {/* Shake animation keyframes */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25%       { transform: translateX(-8px); }
          75%       { transform: translateX(8px); }
        }
      `}</style>
    </div>
  );
};

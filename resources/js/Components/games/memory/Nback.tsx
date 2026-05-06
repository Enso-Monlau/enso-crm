import React, { useState, useRef, useEffect, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Brain, Target, BarChart2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type NLevel = 1 | 2 | 3;
type FeedbackState = 'idle' | 'correct' | 'wrong' | 'miss';

interface Trial {
  stimulus: string;
  isTarget: boolean;
}

interface TrialResult {
  trialNumber:   number;
  level:         NLevel;
  stimulus:      string;
  isTarget:      boolean;
  responded:     boolean;
  correct:       boolean;
  falsePositive: boolean;
  miss:          boolean;
  responseTime:  number | null;
}

interface LevelSummary {
  level:          NLevel;
  hits:           number;
  misses:         number;
  falsePositives: number;
  trueNegatives:  number;
  accuracy:       number;
  avgRT:          number;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalTrials:         number;
    totalCorrect:        number;
    accuracy:            number;
    falsePositives:      number;
    misses:              number;
    averageResponseTime: number;
    performanceDrop:     number;
  };
  levelSummaries:  LevelSummary[];
  detailedResults: TrialResult[];
}

interface NBackProps {
  onGameComplete: (result: GameSummary) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STIMULI = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const GAME_CONFIG = {
  levels:          [1, 2, 3] as NLevel[],
  trialsPerLevel:  20,
  targetRatio:     0.33,
  stimulusMs:      800,   // visible duration of the letter
  isiMs:           1200,  // blank interval between stimuli
  responseCutoff:  1900,  // deadline to respond after stimulus onset
};

// ─── Trial generator ──────────────────────────────────────────────────────────

function buildLevel(n: NLevel): Trial[] {
  const trials: Trial[] = [];
  const pool = [...STIMULI];

  for (let i = 0; i < n; i++) {
    trials.push({ stimulus: pool[Math.floor(Math.random() * pool.length)], isTarget: false });
  }

  for (let i = n; i < GAME_CONFIG.trialsPerLevel; i++) {
    const shouldBeTarget = Math.random() < GAME_CONFIG.targetRatio;
    if (shouldBeTarget) {
      trials.push({ stimulus: trials[i - n].stimulus, isTarget: true });
    } else {
      const nBackStimulus = trials[i - n].stimulus;
      const options = pool.filter(s => s !== nBackStimulus);
      trials.push({ stimulus: options[Math.floor(Math.random() * options.length)], isTarget: false });
    }
  }

  return trials;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function FeedbackIcon({ state }: { state: FeedbackState }) {
  if (state === 'correct')
    return <CheckCircle className="w-10 h-10 text-state-success" />;
  if (state === 'wrong')
    return (
      <div className="flex flex-col items-center gap-1">
        <XCircle className="w-10 h-10 text-state-error" />
        <span className="text-xs font-semibold text-state-error font-sans">No coincidía</span>
      </div>
    );
  if (state === 'miss')
    return (
      <div className="flex flex-col items-center gap-1">
        <AlertTriangle className="w-10 h-10 text-state-warning" />
        <span className="text-xs font-semibold text-state-warning font-sans">¡Coincidía! Debías pulsar</span>
      </div>
    );
  return <span className="text-4xl text-border-line font-sans">·</span>;
}

// ─── Main component ───────────────────────────────────────────────────────────

export const NBack: React.FC<NBackProps> = ({ onGameComplete }) => {
  const [gamePhase, setGamePhase]         = useState<'instructions' | 'demo' | 'levelIntro' | 'playing' | 'finished'>('instructions');
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [trials, setTrials]               = useState<Trial[]>([]);
  const [trialIndex, setTrialIndex]       = useState(0);
  const [allResults, setAllResults]       = useState<TrialResult[]>([]);
  const [showStimulus, setShowStimulus]   = useState(false);
  const [currentStimulus, setCurrentStimulus] = useState('');
  const [feedback, setFeedback]           = useState<FeedbackState>('idle');
  const [pressedThisTrial, setPressedThisTrial] = useState(false);
  const [countdown, setCountdown]         = useState(3);

  // Demo mode
  const [demoStep, setDemoStep]           = useState(0);
  const DEMO_SEQ = ['C', 'A', 'B', 'A', 'C'];
  const DEMO_N   = 2;
  // index 3 ('A') matches index 1 ('A') — 2 back → target
  const DEMO_TARGETS = [false, false, false, true, false];

  // Refs (avoid stale closures in timers)
  const trialsRef          = useRef<Trial[]>([]);
  const trialIndexRef      = useRef(0);
  const allResultsRef      = useRef<TrialResult[]>([]);
  const currentLevelIdxRef = useRef(0);
  const pressedRef         = useRef(false);
  const stimulusStartRef   = useRef<number | null>(null);
  const phaseTimerRef      = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { trialsRef.current          = trials;          }, [trials]);
  useEffect(() => { trialIndexRef.current      = trialIndex;      }, [trialIndex]);
  useEffect(() => { allResultsRef.current      = allResults;      }, [allResults]);
  useEffect(() => { currentLevelIdxRef.current = currentLevelIdx; }, [currentLevelIdx]);

  useEffect(() => () => clearTimeout(phaseTimerRef.current ?? undefined), []);

  // ── Derived ────────────────────────────────────────────────────────────────

  const currentLevel  = GAME_CONFIG.levels[currentLevelIdx] as NLevel;
  const progressPct   = trials.length > 0 ? (trialIndex / trials.length) * 100 : 0;
  const levelResults  = allResults.filter(r => r.level === currentLevel);
  const hitsThisLevel = levelResults.filter(r => r.responded && r.isTarget).length;
  const fpsThisLevel  = levelResults.filter(r => r.falsePositive).length;

  const clearPhaseTimer = () => {
    if (phaseTimerRef.current) clearTimeout(phaseTimerRef.current);
  };

  // ── Game flow ──────────────────────────────────────────────────────────────

  const startGame = () => {
    setAllResults([]);
    allResultsRef.current = [];
    setCurrentLevelIdx(0);
    currentLevelIdxRef.current = 0;
    showLevelIntro(0);
  };

  const showLevelIntro = (levelIdx: number) => {
    setGamePhase('levelIntro');
    setCountdown(3);
    let count = 3;
    const tick = setInterval(() => {
      count--;
      setCountdown(count);
      if (count === 0) {
        clearInterval(tick);
        startLevel(levelIdx);
      }
    }, 1000);
  };

  const startLevel = (levelIdx: number) => {
    const level     = GAME_CONFIG.levels[levelIdx] as NLevel;
    const newTrials = buildLevel(level);
    setTrials(newTrials);
    trialsRef.current = newTrials;
    setTrialIndex(0);
    trialIndexRef.current = 0;
    setGamePhase('playing');
    setFeedback('idle');
    runTrial(newTrials, 0, levelIdx);
  };

  const runTrial = (trialList: Trial[], idx: number, levelIdx: number) => {
    if (idx >= trialList.length) {
      endLevel(levelIdx);
      return;
    }

    pressedRef.current = false;
    setPressedThisTrial(false);
    setFeedback('idle');
    setShowStimulus(false);

    // Brief blank before stimulus
    phaseTimerRef.current = setTimeout(() => {
      setCurrentStimulus(trialList[idx].stimulus);
      setShowStimulus(true);
      stimulusStartRef.current = Date.now();

      // Hide stimulus after stimulusMs
      phaseTimerRef.current = setTimeout(() => {
        setShowStimulus(false);

        // Wait remainder of ISI then evaluate
        phaseTimerRef.current = setTimeout(() => {
          evaluateTrial(trialList, idx, levelIdx);
        }, GAME_CONFIG.isiMs - 200);
      }, GAME_CONFIG.stimulusMs);
    }, 300);
  };

  const handlePress = useCallback(() => {
    if (pressedRef.current) return;
    pressedRef.current = true;
    setPressedThisTrial(true);
    const rt = stimulusStartRef.current ? Date.now() - stimulusStartRef.current : null;
    (window as any).__nbackRT = rt;
  }, []);

  useEffect(() => {
    if (gamePhase !== 'playing') return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); handlePress(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [gamePhase, handlePress]);

  const evaluateTrial = (trialList: Trial[], idx: number, levelIdx: number) => {
    const trial     = trialList[idx];
    const responded = pressedRef.current;
    const rt        = responded ? ((window as any).__nbackRT ?? null) : null;

    const isTarget      = trial.isTarget;
    const correct       = (responded && isTarget) || (!responded && !isTarget);
    const falsePositive = responded && !isTarget;
    const miss          = !responded && isTarget;

    const result: TrialResult = {
      trialNumber: idx + 1,
      level:       GAME_CONFIG.levels[levelIdx] as NLevel,
      stimulus:    trial.stimulus,
      isTarget,
      responded,
      correct,
      falsePositive,
      miss,
      responseTime: rt,
    };

    const fb: FeedbackState = correct ? 'correct' : miss ? 'miss' : 'wrong';
    setFeedback(fb);

    setAllResults(prev => {
      const updated = [...prev, result];
      allResultsRef.current = updated;
      return updated;
    });

    const nextIdx = idx + 1;
    phaseTimerRef.current = setTimeout(() => {
      setTrialIndex(nextIdx);
      trialIndexRef.current = nextIdx;
      runTrial(trialList, nextIdx, levelIdx);
    }, 400);
  };

  const endLevel = (levelIdx: number) => {
    const nextLevelIdx = levelIdx + 1;
    if (nextLevelIdx >= GAME_CONFIG.levels.length) {
      finishGame();
    } else {
      setCurrentLevelIdx(nextLevelIdx);
      currentLevelIdxRef.current = nextLevelIdx;
      phaseTimerRef.current = setTimeout(() => showLevelIntro(nextLevelIdx), 1000);
    }
  };

  const finishGame = () => {
    clearPhaseTimer();
    setGamePhase('finished');

    const res = allResultsRef.current;

    const levelSummaries: LevelSummary[] = GAME_CONFIG.levels.map(level => {
      const lr      = res.filter(r => r.level === level);
      const hits    = lr.filter(r => r.responded && r.isTarget).length;
      const misses  = lr.filter(r => r.miss).length;
      const fps     = lr.filter(r => r.falsePositive).length;
      const tns     = lr.filter(r => !r.responded && !r.isTarget).length;
      const correct = lr.filter(r => r.correct).length;
      const rts     = lr.filter(r => r.responseTime !== null).map(r => r.responseTime as number);
      return {
        level,
        hits,
        misses,
        falsePositives: fps,
        trueNegatives:  tns,
        accuracy: lr.length ? Math.round((correct / lr.length) * 100) : 0,
        avgRT:    rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0,
      };
    });

    const acc1   = levelSummaries[0]?.accuracy ?? 0;
    const acc3   = levelSummaries[2]?.accuracy ?? 0;
    const allRTs = res.filter(r => r.responseTime !== null).map(r => r.responseTime as number);

    onGameComplete({
      gameType: 'n-back',
      summary: {
        totalTrials:         res.length,
        totalCorrect:        res.filter(r => r.correct).length,
        accuracy:            res.length ? Math.round((res.filter(r => r.correct).length / res.length) * 100) : 0,
        falsePositives:      res.filter(r => r.falsePositive).length,
        misses:              res.filter(r => r.miss).length,
        averageResponseTime: allRTs.length ? Math.round(allRTs.reduce((a, b) => a + b, 0) / allRTs.length) : 0,
        performanceDrop:     acc1 - acc3,
      },
      levelSummaries,
      detailedResults: res,
    });
  };

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Instrucciones
  // ══════════════════════════════════════════════════════════════════════════

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center gap-6 p-6 max-w-lg mx-auto">

        {/* Title */}
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Brain className="w-6 h-6 text-brand-primary" />
            <h2 className="text-2xl font-bold text-text-main font-sans">N-Back</h2>
          </div>
          <p className="text-text-muted text-sm font-sans">Prueba de memoria de trabajo</p>
        </div>

        {/* Core rule — single big card */}
        <Card className="w-full gap-4">
          <p className="text-sm font-bold text-text-main font-sans uppercase tracking-wide">¿Cómo funciona?</p>

          <p className="text-sm text-text-body font-sans leading-relaxed">
            Verás letras aparecer una a una. Tu tarea es muy simple:
          </p>

          {/* Rule highlight */}
          <div className="bg-brand-surface border border-brand-primary rounded-xl px-4 py-3 text-center">
            <p className="text-sm font-semibold text-brand-primary font-sans leading-snug">
              Pulsa el botón cuando la letra de ahora<br />
              sea <span className="underline underline-offset-2">igual</span> a la que apareció <span className="underline underline-offset-2">N letras antes</span>
            </p>
          </div>

          {/* Animated demo sequence */}
          <div className="space-y-2">
            <p className="text-xs text-text-muted font-sans font-medium uppercase tracking-wide">Ejemplo con 2-back (recordar 2 letras atrás)</p>

            {/* sequence */}
            <div className="flex items-end gap-2 justify-center flex-wrap">
              {DEMO_SEQ.map((letter, i) => {
                const isHighlighted = i === 1 || i === 3; // the matching pair
                const isCurrentTarget = i === 3;
                return (
                  <div key={i} className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] text-text-muted font-sans font-medium">
                      {i === 0 ? 'turno 1' : i === 1 ? 'turno 2' : i === 2 ? 'turno 3' : i === 3 ? 'turno 4' : 'turno 5'}
                    </span>
                    <div
                      className={[
                        'w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold font-sans border-2 transition-all',
                        isCurrentTarget
                          ? 'bg-brand-primary text-white border-brand-primary shadow-md'
                          : isHighlighted
                          ? 'bg-brand-surface text-brand-primary border-brand-primary'
                          : 'bg-bg-app text-text-muted border-border-line',
                      ].join(' ')}
                    >
                      {letter}
                    </div>
                    {isCurrentTarget && (
                      <span className="text-[10px] font-bold text-brand-primary font-sans">¡PULSA!</span>
                    )}
                    {i === 3 && (
                      <span className="text-[10px] text-text-muted font-sans text-center">= turno 2</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Arrow connecting the pair */}
            <div className="flex items-center justify-center">
              <p className="text-xs text-text-body font-sans bg-bg-app border border-border-line rounded-md px-3 py-1.5 inline-block">
                <strong className="text-brand-primary">A</strong> apareció en turno 2 → en turno 4 vuelve a aparecer <strong className="text-brand-primary">A</strong> → ¡son iguales! → <span className="font-semibold">Pulsa</span>
              </p>
            </div>
          </div>

          {/* Two cases */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1.5 bg-state-success-subtle border border-state-success rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-state-success shrink-0" />
                <span className="text-xs font-bold text-state-success font-sans">Pulsa si…</span>
              </div>
              <p className="text-xs text-text-body font-sans leading-snug">
                La letra actual <strong>es igual</strong> a la de hace N turnos
              </p>
            </div>
            <div className="flex flex-col gap-1.5 bg-bg-app border border-border-line rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-text-muted shrink-0" />
                <span className="text-xs font-bold text-text-muted font-sans">No pulses si…</span>
              </div>
              <p className="text-xs text-text-body font-sans leading-snug">
                La letra actual <strong>es diferente</strong> a la de hace N turnos
              </p>
            </div>
          </div>
        </Card>

        {/* Levels summary */}
        <Card className="w-full gap-3">
          <p className="text-sm font-bold text-text-main font-sans uppercase tracking-wide">Niveles del juego</p>
          <div className="flex flex-col gap-2">
            {[
              { level: 1, label: '1-Back', desc: 'Recuerda la letra anterior (la de hace 1 turno)', color: 'bg-state-success-subtle border-state-success text-state-success' },
              { level: 2, label: '2-Back', desc: 'Recuerda la letra de hace 2 turnos', color: 'bg-state-warning-subtle border-state-warning text-state-warning' },
              { level: 3, label: '3-Back', desc: 'Recuerda la letra de hace 3 turnos', color: 'bg-state-error-subtle border-state-error text-state-error' },
            ].map(({ level, label, desc, color }) => (
              <div key={level} className={`flex items-center gap-3 border rounded-lg px-3 py-2 ${color}`}>
                <span className="text-sm font-bold font-sans w-16 shrink-0">{label}</span>
                <span className="text-xs font-sans">{desc}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-text-muted font-sans">
            Jugarás los 3 niveles en orden, con {GAME_CONFIG.trialsPerLevel} letras cada uno.
          </p>
        </Card>

        {/* Quick tips */}
        <Card className="w-full gap-2">
          <p className="text-sm font-bold text-text-main font-sans uppercase tracking-wide">Consejos</p>
          {[
            'Mantén en mente SOLO la letra de N turnos atrás, no todas.',
            'Si dudas, es mejor no pulsar que pulsar por error.',
            'Puedes pulsar la barra espaciadora en lugar del botón.',
          ].map((tip, i) => (
            <p key={i} className="text-xs text-text-body font-sans flex gap-2">
              <span className="text-brand-primary font-bold shrink-0">·</span>
              {tip}
            </p>
          ))}
        </Card>

        <Button onClick={startGame} className="w-full h-12 text-base font-semibold">
          Comenzar — Nivel 1-Back
        </Button>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Level intro / countdown
  // ══════════════════════════════════════════════════════════════════════════

  if (gamePhase === 'levelIntro') {
    const level    = GAME_CONFIG.levels[currentLevelIdxRef.current] as NLevel;
    const isFirst  = currentLevelIdxRef.current === 0;
    return (
      <div className="flex flex-col items-center justify-center min-h-96 gap-5 p-6 text-center">
        <Badge
          label={`Nivel ${level}-Back`}
          variant="blue"
          withDot={false}
          className="h-8 px-4 text-sm font-bold"
        />

        <div className="bg-brand-surface border border-brand-primary rounded-xl px-5 py-4 max-w-xs">
          <p className="text-sm font-semibold text-brand-primary font-sans">
            Recuerda la letra de hace <span className="text-2xl font-bold">{level}</span> turno{level > 1 ? 's' : ''}
          </p>
          <p className="text-xs text-text-muted font-sans mt-1">
            Pulsa el botón cada vez que coincida
          </p>
        </div>

        {/* Mini cheatsheet: show last N slots */}
        <div className="flex gap-2 items-center">
          {Array.from({ length: level }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="w-10 h-10 rounded-lg border-2 border-dashed border-brand-primary bg-brand-surface flex items-center justify-center text-brand-primary font-bold text-sm font-sans">
                ?
              </div>
              <span className="text-[10px] text-text-muted font-sans">
                {i === level - 1 ? `←${level}` : ''}
              </span>
            </div>
          ))}
          <div className="w-1 h-0.5 bg-border-line mx-1" />
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-lg border-2 border-brand-primary bg-brand-primary flex items-center justify-center text-white font-bold text-sm font-sans">
              ?
            </div>
            <span className="text-[10px] text-brand-primary font-sans font-bold">ahora</span>
          </div>
        </div>

        <span className="text-8xl font-bold text-brand-primary font-sans tabular-nums" style={{ lineHeight: 1 }}>
          {countdown}
        </span>
        <p className="text-text-muted text-sm font-sans">
          {isFirst ? 'El juego empieza en…' : 'Prepárate para el siguiente nivel…'}
        </p>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Finished
  // ══════════════════════════════════════════════════════════════════════════

  if (gamePhase === 'finished') {
    const res        = allResultsRef.current;
    const overallAcc = res.length
      ? Math.round((res.filter(r => r.correct).length / res.length) * 100)
      : 0;

    const levelStats = GAME_CONFIG.levels.map(level => {
      const lr      = res.filter(r => r.level === level);
      const correct = lr.filter(r => r.correct).length;
      return {
        level,
        acc:    lr.length ? Math.round((correct / lr.length) * 100) : 0,
        hits:   lr.filter(r => r.responded && r.isTarget).length,
        misses: lr.filter(r => r.miss).length,
        fps:    lr.filter(r => r.falsePositive).length,
        rts:    lr.filter(r => r.responseTime !== null).map(r => r.responseTime as number),
      };
    });

    return (
      <div className="flex flex-col items-center gap-6 p-6 max-w-lg mx-auto">
        <div className="text-center space-y-1">
          <span className="text-5xl">🧠</span>
          <h2 className="text-xl font-bold text-text-main font-sans">¡Prueba completada!</h2>
          <p className="text-text-muted text-sm font-sans">Precisión global: <strong className="text-brand-primary">{overallAcc}%</strong></p>
        </div>

        {/* Per-level accuracy bars */}
        <Card className="w-full gap-4">
          <span className="text-sm font-semibold text-text-main font-sans">Precisión por nivel</span>
          {levelStats.map(({ level, acc, hits, misses, fps }) => (
            <div key={level} className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-text-main font-sans">{level}-Back</span>
                <span className="text-sm font-bold text-brand-primary font-sans tabular-nums">{acc}%</span>
              </div>
              <div className="w-full h-2.5 bg-border-line rounded-full overflow-hidden">
                <div
                  className={[
                    'h-full rounded-full transition-all duration-700',
                    acc >= 80 ? 'bg-state-success' : acc >= 60 ? 'bg-state-warning' : 'bg-state-error',
                  ].join(' ')}
                  style={{ width: `${acc}%` }}
                />
              </div>
              <div className="flex gap-3 text-[10px] text-text-muted font-sans">
                <span>✓ Aciertos: {hits}</span>
                <span>✗ Omisiones: {misses}</span>
                <span>! Falsos positivos: {fps}</span>
              </div>
            </div>
          ))}
        </Card>

        <p className="text-text-muted text-xs font-sans italic text-center">Procesando resultados…</p>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER: Playing
  // ══════════════════════════════════════════════════════════════════════════

  return (
    <div className="flex flex-col gap-3 p-4 max-w-md mx-auto">

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge
            label={`${currentLevel}-Back`}
            variant="blue"
            withDot={false}
            className="h-7 px-3 text-sm font-bold"
          />
          <span className="text-xs text-text-muted font-sans tabular-nums">
            {trialIndex} / {trials.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-state-success font-sans">✓ {hitsThisLevel}</span>
          {fpsThisLevel > 0 && (
            <span className="text-xs font-semibold text-state-error font-sans">! {fpsThisLevel}</span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* ── Stimulus display ─────────────────────────────────────────────── */}
      <div
        className={[
          'flex flex-col items-center justify-center rounded-2xl border-2 min-h-44 gap-2 transition-colors duration-150',
          feedback === 'correct' ? 'bg-state-success-subtle border-state-success' :
          feedback === 'wrong'   ? 'bg-state-error-subtle   border-state-error'   :
          feedback === 'miss'    ? 'bg-state-warning-subtle border-state-warning'  :
          showStimulus           ? 'bg-bg-card border-brand-primary shadow-sm'     :
                                   'bg-bg-card border-border-line',
        ].join(' ')}
      >
        {showStimulus ? (
          <>
            <span
              className={[
                'text-7xl font-bold font-sans tracking-widest transition-all',
                pressedThisTrial ? 'text-brand-primary' : 'text-text-main',
              ].join(' ')}
            >
              {currentStimulus}
            </span>
            {pressedThisTrial && (
              <span className="text-xs font-semibold text-brand-primary font-sans animate-pulse">Registrado ✓</span>
            )}
          </>
        ) : (
          <FeedbackIcon state={feedback} />
        )}
      </div>

      {/* ── Action button ────────────────────────────────────────────────── */}
      <button
        onClick={handlePress}
        disabled={pressedThisTrial}
        className={[
          'w-full py-5 rounded-xl border-2 font-sans font-bold text-base uppercase tracking-wide',
          'transition-all duration-100 select-none focus:outline-none',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          pressedThisTrial
            ? 'bg-brand-primary border-brand-primary text-white'
            : 'bg-brand-surface border-brand-primary text-brand-primary',
          !pressedThisTrial ? 'hover:enabled:bg-brand-primary hover:enabled:text-white active:enabled:scale-95' : '',
        ].join(' ')}
      >
        {pressedThisTrial ? '✓ Pulsado' : `¡Coincide! — Pulsa aquí (o Espacio)`}
      </button>

      {/* Instruction reminder under the button */}
      <p className="text-center text-[11px] text-text-muted font-sans">
        Solo pulsa si la letra de arriba <strong>es igual</strong> a la que recuerdas · Si no coincide, <strong>no hagas nada</strong>
      </p>

      {/* Live history dots — solo feedback de acierto/error, SIN mostrar las letras */}
      {levelResults.length > 0 && (
        <div className="flex gap-1 flex-wrap pt-1">
          {levelResults.slice(-15).map((r, i) => (
            <div
              key={i}
              title={r.isTarget ? (r.responded ? 'Acierto' : 'Omisión') : (r.responded ? 'Falso positivo' : 'Correcto')}
              className={[
                'w-5 h-5 rounded-full border-2',
                r.correct
                  ? r.isTarget
                    ? 'bg-state-success border-state-success'
                    : 'bg-bg-app border-border-line'
                  : r.miss
                  ? 'bg-state-warning border-state-warning'
                  : 'bg-state-error border-state-error',
              ].join(' ')}
            />
          ))}
        </div>
      )}
    </div>
  );
};

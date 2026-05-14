import React, { useState, useEffect, useRef } from 'react';
import { Target, Timer, MousePointerClick, StopCircle, Zap, Trophy, OctagonAlert } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { StopSignalResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL          = 40;
const TIEMPO         = 120;        // segundos totales
const GO_DURATION    = 1000;       // ms que se ve el círculo go
const ISI_BASE       = 600;        // inter-stimulus interval base (ms)
const STOP_RATIO     = 0.25;       // 25% de ensayos llevan señal de stop

// Stop Signal Delay (SSD) — empieza en 250 ms y se ajusta dinámicamente
// (si para bien → +50 ms / si no para → -50 ms)
const SSD_INITIAL    = 250;
const SSD_STEP       = 50;
const SSD_MIN        = 50;
const SSD_MAX        = 750;

// ─── Types ────────────────────────────────────────────────────────────────────

type Fase = 'instructions' | 'countdown' | 'playing' | 'finished';
type FeedbackType = 'correct_go' | 'correct_stop' | 'failed_stop' | 'omission' | null;
type TrialType = 'go' | 'stop';

interface TrialResult {
  trialNumber:    number;
  trialType:      TrialType;
  responded:      boolean;
  responseTimeMs: number | null;
  ssd:            number | null;   // solo en stop trials
  inhibited:      boolean;         // solo relevante en stop trials
  correct:        boolean;
  timestamp:      number;
}

interface GameSummary {
  gameType: string;
  summary: Record<string, number | string>;
  detailedResults: TrialResult[];
}

interface StopSignalProps {
onGameComplete: (result: StopSignalResult) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generarSecuencia(): TrialType[] {
  const stopCount = Math.round(TOTAL * STOP_RATIO);
  const seq: TrialType[] = [
    ...Array(stopCount).fill('stop' as TrialType),
    ...Array(TOTAL - stopCount).fill('go' as TrialType),
  ];
  for (let i = seq.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [seq[i], seq[j]] = [seq[j], seq[i]];
  }
  // Avoid stop trials on first 2 positions
  while (seq[0] === 'stop' || seq[1] === 'stop') {
    const j = Math.floor(Math.random() * seq.length);
    [seq[0], seq[j]] = [seq[j], seq[0]];
  }
  return seq;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const StopSignal: React.FC<StopSignalProps> = ({ onGameComplete }) => {
  const [fase,        setFase]        = useState<Fase>('instructions');
  const [showGo,      setShowGo]      = useState(false);
  const [showStop,    setShowStop]    = useState(false);
  const [feedback,    setFeedback]    = useState<FeedbackType>(null);
  const [cuenta,      setCuenta]      = useState(3);
  const [indice,      setIndice]      = useState(0);
  const [timeLeft,    setTimeLeft]    = useState(TIEMPO);

  // Refs (to avoid stale closures in timeouts)
  const secuenciaRef  = useRef<TrialType[]>([]);
  const resultsRef    = useRef<TrialResult[]>([]);
  const respondidoRef = useRef(false);
  const tInicioRef    = useRef(0);
  const indiceRef     = useRef(0);
  const ssdRef        = useRef(SSD_INITIAL);
  const showStopRef   = useRef(false);  // mirrors showStop for closure access
  const gameStartRef  = useRef<number>(0);

  const t1 = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t2 = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t3 = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearTimeout(t3.current!);
    clearInterval(timerRef.current!);
  }, []);

  // Spacebar / click handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fase === 'playing' && e.code === 'Space') { e.preventDefault(); responder(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fase, showGo]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Timer ──────────────────────────────────────────────────────────────────

  const startTimer = () => {
    setTimeLeft(TIEMPO);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); terminar(); return 0; }
        return t - 1;
      });
    }, 1000);
  };

  // ── Feedback flash ─────────────────────────────────────────────────────────

  function mostrarFeedback(tipo: FeedbackType) {
    setFeedback(tipo);
    setTimeout(() => setFeedback(null), 400);
  }

  // ── Save result ────────────────────────────────────────────────────────────

  function guardar(r: Omit<TrialResult, 'trialNumber' | 'timestamp'>) {
    resultsRef.current.push({
      ...r,
      trialNumber: indiceRef.current + 1,
      timestamp:   Date.now(),
    });
  }

  // ── Finish ─────────────────────────────────────────────────────────────────

  function terminar() {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearTimeout(t3.current!);
    clearInterval(timerRef.current!);
    setFase('finished');

    const res        = resultsRef.current;
    const goTrials   = res.filter(r => r.trialType === 'go');
    const stopTrials = res.filter(r => r.trialType === 'stop');

    const goRTs      = goTrials.filter(r => r.responseTimeMs).map(r => r.responseTimeMs as number);
    const meanGoRT   = goRTs.length ? Math.round(goRTs.reduce((a, b) => a + b, 0) / goRTs.length) : 0;

    const inhibited     = stopTrials.filter(r => r.inhibited).length;
    const failedStop    = stopTrials.filter(r => !r.inhibited).length;
    const omissions     = goTrials.filter(r => !r.responded).length;

    // SSRT (Stop Signal Reaction Time) — método de integración:
    // SSRT ≈ media de Go RT − SSD final
    const ssrt = meanGoRT - ssdRef.current;

    setTimeout(() => {
      onGameComplete({
        numErrors: failedStop + omissions,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType:     'stopsignal',
            totalTrials:  res.length,
            totalAnswers: res.length,
            goTrials:             goTrials.length,
            stopTrials:           stopTrials.length,
            correctAnswers:       res.filter(r => r.correct).length,
            accuracy:             res.length ? Math.round((res.filter(r => r.correct).length / res.length) * 100) : 0,
            goAccuracy:           goTrials.length ? Math.round((goTrials.filter(r => r.correct).length / goTrials.length) * 100) : 0,
            inhibitionRate:       stopTrials.length ? Math.round((inhibited / stopTrials.length) * 100) : 0,
            failedStops:          failedStop,
            omissions,
            meanGoRT,
            finalSSD:             ssdRef.current,
            ssrt:                 ssrt > 0 ? ssrt : 0,
            impulsivityIndex:     failedStop > inhibited ? 'high' : 'normal',
            detailedResults: res,
          }
        ],
      });
    }, 100);
  }

  // ── Core trial logic ───────────────────────────────────────────────────────

  function siguienteTrial(seq: TrialType[], i: number) {
    if (i >= seq.length) { terminar(); return; }

    respondidoRef.current = false;
    indiceRef.current     = i;
    setIndice(i);

    const tipo = seq[i];

    // Show GO circle
    setShowGo(true);
    showStopRef.current = false;
    tInicioRef.current  = Date.now();

    if (tipo === 'stop') {
      // After SSD ms, overlay the stop signal
      t1.current = setTimeout(() => {
        setShowStop(true);
        showStopRef.current = true;
      }, ssdRef.current);
    }

    // Hide GO after GO_DURATION
    t2.current = setTimeout(() => {
      setShowGo(false);
      setShowStop(false);
      showStopRef.current = false;
    }, GO_DURATION);

    // Evaluate after trial window
    t3.current = setTimeout(() => {
      if (!respondidoRef.current) {
        if (tipo === 'go') {
          // Omission error
          guardar({ trialType: 'go', responded: false, responseTimeMs: null, ssd: null, inhibited: false, correct: false });
          mostrarFeedback('omission');
        } else {
          // Correctly inhibited stop trial
          ssdRef.current = Math.min(ssdRef.current + SSD_STEP, SSD_MAX);
          guardar({ trialType: 'stop', responded: false, responseTimeMs: null, ssd: ssdRef.current, inhibited: true, correct: true });
          mostrarFeedback('correct_stop');
        }
      }
      setTimeout(() => siguienteTrial(seq, i + 1), ISI_BASE);
    }, GO_DURATION + 300);
  }

  // ── Response handler ───────────────────────────────────────────────────────

  function responder() {
    if (respondidoRef.current || !showGo) return;
    respondidoRef.current = true;

    const rt   = Date.now() - tInicioRef.current;
    const tipo = secuenciaRef.current[indiceRef.current];
    const hadStop = showStopRef.current;

    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearTimeout(t3.current!);

    setShowGo(false);
    setShowStop(false);
    showStopRef.current = false;

    if (tipo === 'go') {
      guardar({ trialType: 'go', responded: true, responseTimeMs: rt, ssd: null, inhibited: false, correct: true });
      mostrarFeedback('correct_go');
      setTimeout(() => siguienteTrial(secuenciaRef.current, indiceRef.current + 1), ISI_BASE);
    } else {
      // Stop trial — responded = failed to inhibit
      ssdRef.current = Math.max(ssdRef.current - SSD_STEP, SSD_MIN);
      guardar({ trialType: 'stop', responded: true, responseTimeMs: rt, ssd: ssdRef.current, inhibited: false, correct: false });
      mostrarFeedback('failed_stop');
      setTimeout(() => siguienteTrial(secuenciaRef.current, indiceRef.current + 1), ISI_BASE);
    }
  }

  // ── Start ──────────────────────────────────────────────────────────────────

  function iniciar() {
    const seq = generarSecuencia();
    secuenciaRef.current = seq;
    resultsRef.current   = [];
    ssdRef.current       = SSD_INITIAL;
    gameStartRef.current = Date.now();
    setFase('countdown');

    let c = 3;
    setCuenta(3);
    const iv = setInterval(() => {
      c--;
      setCuenta(c);
      if (c === 0) {
        clearInterval(iv);
        setFase('playing');
        startTimer();
        siguienteTrial(seq, 0);
      }
    }, 1000);
  }

  // ── Visual helpers ─────────────────────────────────────────────────────────

  const timerVariant = timeLeft <= 10 ? 'red' : timeLeft <= 30 ? 'yellow' : 'blue';

  const areaClass = (() => {
    if (feedback === 'correct_go')   return 'bg-state-success-subtle border-state-success ring-4 ring-state-success/30';
    if (feedback === 'correct_stop') return 'bg-brand-surface border-brand-primary ring-4 ring-brand-primary/30';
    if (feedback === 'failed_stop')  return 'bg-state-error-subtle border-state-error ring-4 ring-state-error/30';
    if (feedback === 'omission')     return 'bg-state-warning-subtle border-state-warning ring-4 ring-state-warning/30';
    return 'bg-bg-app border-border-line hover:border-brand-primary/30';
  })();

  // ── RENDER: Instructions ───────────────────────────────────────────────────

  if (fase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Stop Signal</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Pulsa <strong className="text-text-main">ESPACIO</strong> o haz{' '}
            <strong className="text-text-main">click</strong> cuando veas el círculo verde.
            Pero si aparece una señal de stop encima,{' '}
            <strong className="text-text-main">frena y no pulses</strong>.
            ¡La señal puede llegar justo después de que aparezca el círculo!
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Ensayos</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Duración</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIEMPO}s</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <StopCircle className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Con stop</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{Math.round(TOTAL * STOP_RATIO)}</span>
          </Card>
        </div>

        {/* Step cards */}
        <div className="flex gap-4 flex-wrap justify-center w-full max-w-md">
          <div className="flex-1 min-w-36 flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-state-success bg-state-success-subtle">
            <div className="w-20 h-20 rounded-full bg-state-success shadow-lg" />
            <p className="text-sm font-bold text-text-main text-center">Círculo verde → <span className="text-state-success">PULSA</span></p>
          </div>

          <div className="flex-1 min-w-36 flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-state-error bg-state-error-subtle">
            <div className="relative w-20 h-20">
              <div className="w-20 h-20 rounded-full bg-state-success shadow-lg opacity-60" />
              <div className="absolute inset-0 flex items-center justify-center">
                <OctagonAlert className="w-14 h-14 text-state-error drop-shadow-lg" strokeWidth={2.5} />
              </div>
            </div>
            <p className="text-sm font-bold text-text-main text-center">+ señal de stop → <span className="text-state-error">FRENA</span></p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-3 bg-state-warning-subtle rounded-lg max-w-sm">
          <Zap className="w-4 h-4 text-state-warning shrink-0" />
          <p className="text-xs text-state-warning font-sans">
            La señal de stop aparece <strong>después</strong> de que el círculo ya esté visible, así que tendrás que frenar a tiempo.
          </p>
        </div>

        <Button onClick={iniciar} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Countdown ──────────────────────────────────────────────────────

  if (fase === 'countdown') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96">
        <span
          key={cuenta}
          className="text-8xl font-black text-brand-primary font-sans"
          style={{ animation: 'countdownPop 0.6s ease-out' }}
        >
          {cuenta || '¡Ya!'}
        </span>
        <p className="text-text-body text-lg font-medium font-sans">Prepárate…</p>
        <style>{`
          @keyframes countdownPop {
            0%   { transform: scale(0.5); opacity: 0; }
            60%  { transform: scale(1.2); opacity: 1; }
            100% { transform: scale(1);   opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  // ── RENDER: Finished ───────────────────────────────────────────────────────

  if (fase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Playing ────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Ensayo ${indice + 1} / ${TOTAL}`}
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

      {/* Timer bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / TIEMPO) * 100}%` }}
        />
      </div>

      {/* Stimulus area */}
      <div
        onClick={responder}
        className={[
          'relative flex items-center justify-center min-h-80 rounded-xl border-2 cursor-pointer',
          'transition-all duration-150 select-none active:scale-[0.98]',
          'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
          areaClass,
        ].join(' ')}
        tabIndex={0}
        role="button"
        aria-label="Área de respuesta"
      >
        {showGo ? (
          <div className="relative flex items-center justify-center">
            {/* GO circle */}
            <div
              className="w-44 h-44 rounded-full shadow-2xl"
              style={{
                background: '#16a34a',
                animation: 'stimulusAppear 0.15s ease-out',
              }}
            />
            {/* STOP overlay */}
            {showStop && (
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ animation: 'stimulusAppear 0.1s ease-out' }}
              >
                <OctagonAlert
                  className="text-state-error drop-shadow-2xl"
                  style={{ width: '7rem', height: '7rem' }}
                  strokeWidth={2.5}
                />
              </div>
            )}
          </div>
        ) : (
          <span className="text-5xl text-text-muted/30 font-thin select-none">+</span>
        )}
      </div>

      {/* Hint */}
      <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body font-sans">
        <MousePointerClick className="w-4 h-4 text-brand-primary shrink-0" />
        <span>
          Presiona{' '}
          <kbd className="mx-1 px-2 py-0.5 rounded bg-text-main text-white text-xs font-bold">ESPACIO</kbd>
          o haz <strong className="text-text-main">click</strong> al verde —{' '}
          <OctagonAlert className="inline w-4 h-4 text-state-error mx-0.5 align-text-bottom" /> frena si aparece la señal
        </span>
      </div>

      <style>{`
        @keyframes stimulusAppear {
          0%   { transform: scale(0);   opacity: 0; }
          60%  { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </div>
  );
};

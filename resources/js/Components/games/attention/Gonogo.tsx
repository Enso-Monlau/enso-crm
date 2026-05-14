import React, { useState, useEffect, useRef } from 'react';
import { Target, Timer, MousePointerClick, Check, X, Trophy } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { GonogoResult } from '../../../../schemas/gameSchemas';

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL = 40;
const TIEMPO = 90;

const ESTIMULOS = {
  GO:   { color: '#16a34a' }, // state-success
  NOGO: { color: '#dc2626' }, // state-error
};

// ─── Types ───────────────────────────────────────────────────────────────────

type Fase = 'instructions' | 'countdown' | 'playing' | 'finished';
type FeedbackType = 'correct' | 'commission' | 'omission' | null;

interface TrialResult {
  type: string;
  stimulusType: 'GO' | 'NOGO';
  responseTime: number | null;
  correct: boolean;
  errorType?: string;
  trialNumber: number;
  timestamp: number;
}

interface GameSummary {
  gameType: string;
  summary: Record<string, number | string>;
  detailedResults: TrialResult[];
}

interface GoNoGoProps {
onGameComplete: (result: GonogoResult) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generarSecuencia(): ('GO' | 'NOGO')[] {
  const totalGo = Math.floor(TOTAL * 0.75);
  const lista: ('GO' | 'NOGO')[] = [
    ...Array(totalGo).fill('GO'),
    ...Array(TOTAL - totalGo).fill('NOGO'),
  ];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const GoNoGo: React.FC<GoNoGoProps> = ({ onGameComplete }) => {
  const [fase, setFase]         = useState<Fase>('instructions');
  const [estimulo, setEstimulo] = useState<{ color: string } | null>(null);
  const [cuenta, setCuenta]     = useState(3);
  const [indice, setIndice]     = useState(0);
  const [feedback, setFeedback] = useState<FeedbackType>(null);
  const [timeLeft, setTimeLeft] = useState(TIEMPO);

  const t1           = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t2           = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const respondio    = useRef(false);
  const tInicio      = useRef(0);
  const indiceRef    = useRef(0);
  const secuenciaRef = useRef<('GO' | 'NOGO')[]>([]);
  const resultsRef   = useRef<TrialResult[]>([]);
  const gameStartRef = useRef<number>(0);

  // Cleanup on unmount
  useEffect(() => () => {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearInterval(timerRef.current!);
  }, []);

  // Spacebar listener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fase === 'playing' && e.code === 'Space') { e.preventDefault(); responder(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fase, estimulo]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Timer ────────────────────────────────────────────────────────────────

  const startTimer = () => {
    setTimeLeft(TIEMPO);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          terminar();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  // ── Game logic ───────────────────────────────────────────────────────────

  function mostrarFeedback(tipo: FeedbackType) {
    setFeedback(tipo);
    setTimeout(() => setFeedback(null), 300);
  }

  function guardarResultado(obj: Omit<TrialResult, 'trialNumber' | 'timestamp'>) {
    resultsRef.current.push({ ...obj, trialNumber: indiceRef.current + 1, timestamp: Date.now() });
  }

  function terminar() {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearInterval(timerRef.current!);
    setFase('finished');

    const res       = resultsRef.current;
    const goTrials  = res.filter(r => r.stimulusType === 'GO');
    const nogoTrials= res.filter(r => r.stimulusType === 'NOGO');
    const comision  = res.filter(r => r.errorType === 'commission').length;
    const omision   = res.filter(r => r.errorType === 'omission').length;
    const rts       = res.filter(r => r.responseTime).map(r => r.responseTime as number);
    const media     = rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0;
    const std       = rts.length
      ? Math.sqrt(rts.reduce((s, r) => s + Math.pow(r - media, 2), 0) / rts.length)
      : 0;
    const correctAnswers = res.filter(r => r.correct).length;

    setTimeout(() => {
      onGameComplete({
        numErrors: comision + omision,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType: 'gonogo',
            totalTrials:         res.length,
            totalAnswers:        res.length,
            correctAnswers,
            accuracy:            res.length ? Math.round((correctAnswers / res.length) * 100) : 0,
            commissionErrors:    comision,
            omissionErrors:      omision,
            commissionRate:      nogoTrials.length ? (comision / nogoTrials.length) * 100 : 0,
            omissionRate:        goTrials.length   ? (omision  / goTrials.length)   * 100 : 0,
            goAccuracy:          goTrials.length   ? (goTrials.filter(r => r.correct).length  / goTrials.length)   * 100 : 0,
            nogoAccuracy:        nogoTrials.length ? (nogoTrials.filter(r => r.correct).length / nogoTrials.length) * 100 : 0,
            averageResponseTime: media,
            fastestResponse:     rts.length ? Math.min(...rts) : 0,
            slowestResponse:     rts.length ? Math.max(...rts) : 0,
            responseVariability: std,
            impulsivityIndex:    comision > omision ? 'high' : 'normal',
            detailedResults: res,
          }
        ],
      });
    }, 100);
  }

  function siguienteEstimulo(lista: ('GO' | 'NOGO')[], i: number) {
    if (i >= lista.length) { terminar(); return; }

    respondio.current = false;
    tInicio.current   = Date.now();
    indiceRef.current = i;
    setIndice(i);
    setEstimulo(ESTIMULOS[lista[i]]);

    t1.current = setTimeout(() => setEstimulo(null), 1000);

    t2.current = setTimeout(() => {
      if (!respondio.current) {
        if (lista[i] === 'NOGO') {
          guardarResultado({ type: 'correct_rejection', stimulusType: 'NOGO', responseTime: null, correct: true });
          mostrarFeedback('correct');
        } else {
          guardarResultado({ type: 'omission', stimulusType: 'GO', responseTime: null, correct: false, errorType: 'omission' });
          mostrarFeedback('omission');
        }
      }
      setTimeout(() => siguienteEstimulo(lista, i + 1), 500);
    }, 1500);
  }

  function responder() {
    if (respondio.current || !estimulo) return;
    respondio.current = true;
    const rt   = Date.now() - tInicio.current;
    const tipo = secuenciaRef.current[indiceRef.current];

    clearTimeout(t1.current!);
    clearTimeout(t2.current!);

    if (tipo === 'GO') {
      guardarResultado({ type: 'correct', stimulusType: 'GO', responseTime: rt, correct: true });
      mostrarFeedback('correct');
    } else {
      guardarResultado({ type: 'commission', stimulusType: 'NOGO', responseTime: rt, correct: false, errorType: 'commission' });
      mostrarFeedback('commission');
    }

    setEstimulo(null);
    setTimeout(() => siguienteEstimulo(secuenciaRef.current, indiceRef.current + 1), 500);
  }

  function iniciar() {
    const seq = generarSecuencia();
    secuenciaRef.current = seq;
    resultsRef.current   = [];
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
        siguienteEstimulo(seq, 0);
      }
    }, 1000);
  }

  // ── Feedback ring colours ────────────────────────────────────────────────

  const feedbackClasses: Record<string, string> = {
    correct:    'ring-4 ring-state-success/40 bg-state-success-subtle border-state-success',
    commission: 'ring-4 ring-state-error/40 bg-state-error-subtle border-state-error',
    omission:   'ring-4 ring-state-warning/40 bg-state-warning-subtle border-state-warning',
  };

  const timerVariant = timeLeft <= 10 ? 'red' : timeLeft <= 30 ? 'yellow' : 'blue';

  // ── RENDER: Instructions ─────────────────────────────────────────────────

  if (fase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Go / No-Go</h2>
          <p className="text-text-body text-sm font-sans max-w-sm">
            Cuando veas el <strong className="text-state-success">círculo verde</strong>, pulsa lo más rápido que puedas.
            Cuando veas el <strong className="text-state-error">círculo rojo</strong>,{' '}
            <strong className="text-text-main">no hagas nada</strong> y quédate quieto.
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Círculos</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Duración</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIEMPO}s</span>
          </Card>
        </div>

        {/* Stimulus examples */}
        <div className="flex gap-6 flex-wrap justify-center">
          {/* GO */}
          <div className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-state-success bg-state-success-subtle min-w-44 transition-all hover:-translate-y-1">
            <div
              className="w-24 h-24 rounded-full shadow-lg"
              style={{ background: ESTIMULOS.GO.color }}
            />
            <span className="text-sm font-bold text-text-main uppercase tracking-wide">Círculo verde</span>
            <div className="flex items-center gap-1.5 text-state-success font-bold text-sm">
              <Check className="w-4 h-4" />
              ¡PULSA!
            </div>
          </div>

          {/* NOGO */}
          <div className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-state-error bg-state-error-subtle min-w-44 transition-all hover:-translate-y-1">
            <div
              className="w-24 h-24 rounded-full shadow-lg"
              style={{ background: ESTIMULOS.NOGO.color }}
            />
            <span className="text-sm font-bold text-text-main uppercase tracking-wide">Círculo rojo</span>
            <div className="flex items-center gap-1.5 text-state-error font-bold text-sm">
              <X className="w-4 h-4" />
              NO PULSES
            </div>
          </div>
        </div>

        <Button onClick={iniciar} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Countdown ────────────────────────────────────────────────────

  if (fase === 'countdown') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96">
        <span
          key={cuenta}
          className="text-8xl font-black text-brand-primary font-sans animate-ping-once"
          style={{ animation: 'countdownPop 0.6s ease-out' }}
        >
          {cuenta || '¡Ya!'}
        </span>
        <p className="text-text-body text-lg font-medium font-sans">Prepárate…</p>

        {/* Inline keyframe */}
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

  // ── RENDER: Finished ─────────────────────────────────────────────────────

  if (fase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Playing ──────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Círculo ${indice + 1} / ${TOTAL}`}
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
          'flex items-center justify-center min-h-80 rounded-xl border-2 cursor-pointer',
          'transition-all duration-200 select-none active:scale-[0.98]',
          'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
          feedback ? feedbackClasses[feedback] : 'bg-bg-app border-border-line hover:border-brand-primary/30',
        ].join(' ')}
        tabIndex={0}
        role="button"
        aria-label="Área de respuesta"
      >
        {estimulo ? (
          <div
            className="w-44 h-44 rounded-full shadow-2xl transition-transform hover:scale-105"
            style={{
              background: estimulo.color,
              animation: 'stimulusAppear 0.2s ease-out',
            }}
          />
        ) : (
          <span className="text-5xl text-text-muted/30 font-thin select-none">+</span>
        )}
      </div>

      {/* Hint */}
      <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body font-sans">
        <MousePointerClick className="w-4 h-4 text-brand-primary shrink-0" />
        <span>
          Presiona <kbd className="mx-1 px-2 py-0.5 rounded bg-text-main text-white text-xs font-bold">ESPACIO</kbd>
          o haz <strong className="text-text-main">click</strong> solo al círculo verde
        </span>
      </div>

      {/* Stimulus appear animation */}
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

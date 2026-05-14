import React, { useState, useEffect, useRef } from 'react';
import { Timer, Search, MousePointerClick, Trophy } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { SustainedAttentionResult } from '../../../../schemas/gameSchemas';

// ─── Constants ───────────────────────────────────────────────────────────────

const DURACION       = 180;
const TIEMPO_ESTIMULO= 800;
const ENTRE_ESTIMULOS= 1200;
const LETRA_OBJETIVO = 'X';
const PROB_OBJETIVO  = 0.15;
const BLOQUE         = 20;

const LETRAS = 'ABCDEFGHJKLMNOPQRSTUVWYZ'.split('');

function letraAleatoria() {
  return LETRAS[Math.floor(Math.random() * LETRAS.length)];
}

// ─── Types ───────────────────────────────────────────────────────────────────

type Fase = 'instructions' | 'countdown' | 'playing' | 'finished';
type FeedbackType = 'hit' | 'miss' | 'false-alarm' | null;

interface Ensayo {
  trialNumber: number;
  letter: string;
  isTarget: boolean;
  responded: boolean;
  responseTime: number | null;
  correct: boolean;
  errorType: string | null;
  timestamp: number;
  block: number;
}

interface SustainedAttentionProps {
  onGameComplete: (result: SustainedAttentionResult) => void;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const SustainedAttention: React.FC<SustainedAttentionProps> = ({ onGameComplete }) => {
  const [fase, setFase]               = useState<Fase>('instructions');
  const [cuenta, setCuenta]           = useState(3);
  const [letraActual, setLetraActual] = useState<string | null>(null);
  const [feedback, setFeedback]       = useState<FeedbackType>(null);
  const [timeLeft, setTimeLeft]       = useState(DURACION);

  const ensayosRef       = useRef<Ensayo[]>([]);
  const ensayoActualRef  = useRef<{ letra: string; esObjetivo: boolean; inicio: number } | null>(null);
  const respondioRef     = useRef(false);
  const t1               = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t2               = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tCuenta          = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef         = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeLeftRef      = useRef(DURACION);
  const gameStartRef     = useRef<number>(0);

  // Cleanup on unmount
  useEffect(() => () => {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearInterval(tCuenta.current!);
    clearInterval(timerRef.current!);
  }, []);

  // Spacebar listener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fase === 'playing' && e.code === 'Space') { e.preventDefault(); responder(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Timer ────────────────────────────────────────────────────────────────

  const startTimer = () => {
    timeLeftRef.current = DURACION;
    setTimeLeft(DURACION);
    timerRef.current = setInterval(() => {
      timeLeftRef.current -= 1;
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) {
        clearInterval(timerRef.current!);
        terminar();
      }
    }, 1000);
  };

  // ── Helpers ──────────────────────────────────────────────────────────────

  function mostrarFeedback(tipo: FeedbackType) {
    setFeedback(tipo);
    setTimeout(() => setFeedback(null), 350);
  }

  function terminar() {
    clearTimeout(t1.current!);
    clearTimeout(t2.current!);
    clearInterval(timerRef.current!);
    setFase('finished');
    setLetraActual(null);

    const ensayos    = ensayosRef.current;
    const objetivos  = ensayos.filter(e => e.isTarget);
    const aciertos   = objetivos.filter(e => e.correct).length;
    const omisiones  = objetivos.filter(e => e.errorType === 'omission').length;
    const comisiones = ensayos.filter(e => e.errorType === 'commission').length;
    const rts        = ensayos.filter(e => e.responseTime).map(e => e.responseTime as number);
    const media      = rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0;
    const std        = rts.length > 1
      ? Math.sqrt(rts.reduce((s, r) => s + Math.pow(r - media, 2), 0) / rts.length)
      : 0;

    const numBloques = Math.ceil(ensayos.length / BLOQUE);
    const blockStats = Array.from({ length: numBloques }, (_, b) => {
      const slice = ensayos.slice(b * BLOQUE, (b + 1) * BLOQUE);
      const bRts  = slice.filter(e => e.responseTime).map(e => e.responseTime as number);
      return {
        block:               b + 1,
        hits:                slice.filter(e => e.isTarget && e.correct).length,
        omissions:           slice.filter(e => e.errorType === 'omission').length,
        commissions:         slice.filter(e => e.errorType === 'commission').length,
        averageResponseTime: bRts.length ? bRts.reduce((a, b) => a + b, 0) / bRts.length : 0,
      };
    });

    setTimeout(() => {
      onGameComplete({
        numErrors: omisiones + comisiones,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType:            'sustained-attention',
            totalAnswers:        ensayos.length,
            correctAnswers:      aciertos,
            incorrectAnswers:    omisiones + comisiones,
            accuracy:            objetivos.length ? (aciertos / objetivos.length) * 100 : 0,
            averageResponseTime: media,
            fastestResponse:     rts.length ? Math.min(...rts) : 0,
            slowestResponse:     rts.length ? Math.max(...rts) : 0,
            omissionErrors:      omisiones,
            commissionErrors:    comisiones,
            omissionRate:        objetivos.length ? (omisiones / objetivos.length) * 100 : 0,
            commissionRate:      (ensayos.length - objetivos.length) > 0
              ? (comisiones / (ensayos.length - objetivos.length)) * 100 : 0,
            responseVariability: std,
            blockStats,
            detailedResults: ensayos.map(e => ({
              trialNumber:  e.trialNumber,
              stimulus:     e.letter,
              response:     e.responded ? 'press' as const : null,
              correct:      e.correct,
              responseTime: e.responseTime,
              timestamp:    e.timestamp,
              block:        e.block,
            })),
          }
        ],
      });
    }, 100);
  }

  function siguienteEstimulo() {
    const esObjetivo = Math.random() < PROB_OBJETIVO;
    const letra      = esObjetivo ? LETRA_OBJETIVO : letraAleatoria();
    const inicio     = Date.now();
    const numero     = ensayosRef.current.length + 1;
    const bloque     = Math.floor(ensayosRef.current.length / BLOQUE) + 1;

    respondioRef.current    = false;
    ensayoActualRef.current = { letra, esObjetivo, inicio };
    setLetraActual(letra);

    t1.current = setTimeout(() => {
      setLetraActual(null);

      if (!respondioRef.current && ensayoActualRef.current) {
        const esObj  = ensayoActualRef.current.esObjetivo;
        const ensayo: Ensayo = {
          trialNumber:  numero,
          letter:       ensayoActualRef.current.letra,
          isTarget:     esObj,
          responded:    false,
          responseTime: null,
          correct:      !esObj,
          errorType:    esObj ? 'omission' : null,
          timestamp:    inicio,
          block:        bloque,
        };
        ensayosRef.current.push(ensayo);
        if (esObj) mostrarFeedback('miss');
      }

      ensayoActualRef.current = null;
      t2.current = setTimeout(siguienteEstimulo, ENTRE_ESTIMULOS);
    }, TIEMPO_ESTIMULO);
  }

  function responder() {
    if (respondioRef.current || !ensayoActualRef.current) return;
    respondioRef.current = true;

    const rt = Date.now() - ensayoActualRef.current.inicio;
    const { letra, esObjetivo, inicio } = ensayoActualRef.current;
    const numero = ensayosRef.current.length + 1;
    const bloque = Math.floor(ensayosRef.current.length / BLOQUE) + 1;

    const ensayo: Ensayo = {
      trialNumber:  numero,
      letter:       letra,
      isTarget:     esObjetivo,
      responded:    true,
      responseTime: rt,
      correct:      esObjetivo,
      errorType:    esObjetivo ? null : 'commission',
      timestamp:    inicio,
      block:        bloque,
    };

    ensayosRef.current.push(ensayo);
    mostrarFeedback(esObjetivo ? 'hit' : 'false-alarm');
  }

  function iniciar() {
    ensayosRef.current = [];
    gameStartRef.current = Date.now();
    setFase('countdown');

    let c = 3;
    setCuenta(3);
    tCuenta.current = setInterval(() => {
      c--;
      setCuenta(c);
      if (c === 0) {
        clearInterval(tCuenta.current!);
        setFase('playing');
        startTimer();
        setTimeout(siguienteEstimulo, 500);
      }
    }, 1000);
  }

  // ── Derived ──────────────────────────────────────────────────────────────

  const progreso   = ((DURACION - timeLeft) / DURACION) * 100;
  const minutos    = Math.floor(timeLeft / 60);
  const segundos   = String(timeLeft % 60).padStart(2, '0');
  const timerLabel = `${minutos}:${segundos}`;

  const feedbackClasses: Record<string, string> = {
    'hit':         'ring-4 ring-state-success/40 bg-state-success-subtle border-state-success',
    'miss':        'ring-4 ring-state-error/40 bg-state-error-subtle border-state-error',
    'false-alarm': 'ring-4 ring-state-warning/40 bg-state-warning-subtle border-state-warning',
  };

  // ── RENDER: Instructions ─────────────────────────────────────────────────

  if (fase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6 max-w-lg mx-auto text-center">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Atención Sostenida</h2>
          <p className="text-text-body text-sm font-sans leading-relaxed">
            Verás letras aparecer una a una en la pantalla.{' '}
            <strong className="text-text-main">
              Pulsa solo cuando veas la letra{' '}
              <span className="inline-block px-1.5 py-0.5 rounded bg-brand-surface text-brand-primary font-bold">
                {LETRA_OBJETIVO}
              </span>
            </strong>.
            Con todas las demás letras, no hagas nada y espera.
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Duración</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{DURACION / 60} min</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Search className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Objetivo</span>
            <span className="text-2xl font-bold text-brand-primary font-mono">{LETRA_OBJETIVO}</span>
          </Card>
        </div>

        {/* Examples */}
        <div className="flex gap-6 flex-wrap justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 flex items-center justify-center rounded-xl bg-brand-surface border-2 border-brand-primary/30 text-4xl font-black font-mono text-brand-primary">
              {LETRA_OBJETIVO}
            </div>
            <span className="text-xs text-text-body font-sans font-semibold text-state-success">← ¡PULSA!</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 flex items-center justify-center rounded-xl bg-bg-app border-2 border-dashed border-border-line text-4xl font-black font-mono text-text-muted">
              M
            </div>
            <span className="text-xs text-text-body font-sans">← No hagas nada</span>
          </div>
        </div>

        {/* Meta info */}
        <div className="flex gap-3 flex-wrap justify-center">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-bg-app border border-border-line text-xs text-text-body font-sans">
            <Timer className="w-3.5 h-3.5" />
            {DURACION / 60} minutos de prueba
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-bg-app border border-border-line text-xs text-text-body font-sans">
            <Search className="w-3.5 h-3.5" />
            Sin puntuación visible
          </div>
        </div>

        <Button onClick={iniciar} className="px-8 h-11 text-base">
          Comenzar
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

  // ── RENDER: Finished ─────────────────────────────────────────────────────

  if (fase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Prueba completada!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Playing ──────────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center gap-4 p-4">

      {/* Progress bar + timer */}
      <div className="w-full max-w-sm space-y-1.5">
        <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
            style={{ width: `${progreso}%` }}
          />
        </div>
        <div className="flex justify-between items-center">
          <Badge
            label={timerLabel}
            variant={timeLeft <= 30 ? 'yellow' : 'blue'}
            withDot={false}
            className="h-6 px-2.5 text-xs font-semibold tabular-nums"
          />
          <span className="text-xs text-text-muted font-sans tabular-nums">
            {minutos}:{segundos} restantes
          </span>
        </div>
      </div>

      {/* Stimulus area */}
      <div
        onClick={responder}
        role="button"
        tabIndex={0}
        aria-label="Área de respuesta"
        className={[
          'flex items-center justify-center w-56 h-56 rounded-2xl border-2 cursor-pointer',
          'transition-all duration-150 select-none active:scale-[0.97]',
          'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
          feedback ? feedbackClasses[feedback] : 'bg-bg-app border-border-line',
        ].join(' ')}
      >
        {letraActual ? (
          <span
            className={[
              'text-8xl font-black font-mono leading-none',
              'transition-all',
              letraActual === LETRA_OBJETIVO ? 'text-brand-primary' : 'text-text-main',
            ].join(' ')}
            style={{ animation: 'letterAppear 0.12s ease-out' }}
          >
            {letraActual}
          </span>
        ) : (
          <span className="text-5xl text-text-muted/30 font-thin select-none">+</span>
        )}
      </div>

      {/* Hint */}
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body font-sans">
        <MousePointerClick className="w-4 h-4 text-brand-primary shrink-0" />
        <span>
          Pulsa{' '}
          <kbd className="mx-1 px-2 py-0.5 rounded bg-text-main text-white text-xs font-bold">ESPACIO</kbd>
          o haz <strong className="text-text-main">clic</strong> solo con la{' '}
          <span className="inline-block px-1 rounded bg-brand-surface text-brand-primary font-bold">
            {LETRA_OBJETIVO}
          </span>
        </span>
      </div>

      <style>{`
        @keyframes letterAppear {
          from { transform: scale(0.7); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </div>
  );
};

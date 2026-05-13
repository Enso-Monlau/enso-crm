import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Ear, Repeat, Timer, Activity, Music2 } from 'lucide-react';
import { RhythmMemoryResult } from '../../../../schemas/gameSchemas';

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 10;
const BEAT_DURATION_MS = 180;
const INTER_BEAT_GAP_MS = 100;
const HIT_TOLERANCE_MS = 350;

const PATTERNS: number[][] = [
  [500, 500, 500],
  [450, 450, 450, 450],
  [400, 400, 800, 400],
  [400, 400, 400, 400, 400],
  [350, 700, 350, 350, 700],
  [300, 600, 300, 600, 300],
  [500, 400, 300, 500, 400, 300],
  [300, 300, 600, 300, 600, 300],
  [350, 350, 700, 350, 350, 700, 350],
  [250, 500, 250, 750, 250, 500, 250],
];

// ─── Types ───────────────────────────────────────────────────────────────────

type Fase = 'instrucciones' | 'escuchando' | 'listo' | 'reproduciendo' | 'fin';

interface RoundResult {
  ronda: number;
  patronBPM: number[];
  golpesEsperados: number;
  golpesDados: number;
  desfases: number[];
  erroresRitmo: number;
  latenciaInicio: number;
  precision: number;
}

interface RhythmMemoryProps {
  onGameComplete: (result: RhythmMemoryResult) => void;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function buildBeatTimestamps(pattern: number[]): number[] {
  const ts: number[] = [0];
  for (let i = 0; i < pattern.length; i++) {
    ts.push(ts[ts.length - 1] + pattern[i]);
  }
  return ts;
}

function calcRoundScore(
  expected: number[],
  hits: number[],
  startRef: number
): { desfases: number[]; erroresRitmo: number; latenciaInicio: number; precision: number } {
  const normHits = hits.map(h => h - startRef);
  const latenciaInicio = normHits.length > 0 ? normHits[0] - expected[0] : 9999;

  let matched = 0;
  const desfases: number[] = [];
  const used = new Set<number>();

  for (const exp of expected) {
    let bestDiff = Infinity;
    let bestIdx = -1;
    normHits.forEach((h, i) => {
      if (used.has(i)) return;
      const d = Math.abs(h - exp);
      if (d < bestDiff) { bestDiff = d; bestIdx = i; }
    });
    if (bestIdx !== -1 && bestDiff <= HIT_TOLERANCE_MS) {
      matched++;
      used.add(bestIdx);
      desfases.push(Math.round(normHits[bestIdx] - exp));
    }
  }

  const erroresRitmo = Math.abs(hits.length - expected.length);
  const avgDesfase = desfases.length > 0
    ? desfases.reduce((a, b) => a + Math.abs(b), 0) / desfases.length
    : HIT_TOLERANCE_MS;

  const hitRate = matched / expected.length;
  const timingScore = Math.max(0, 1 - avgDesfase / HIT_TOLERANCE_MS);
  const precision = Math.round((hitRate * 0.6 + timingScore * 0.4) * 100);

  return { desfases, erroresRitmo, latenciaInicio: Math.round(latenciaInicio), precision };
}

// ─── Component ───────────────────────────────────────────────────────────────

export const RhythmMemory: React.FC<RhythmMemoryProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<Fase>('instrucciones');
  const [ronda, setRonda] = useState(0);
  const [resultados, setResultados] = useState<RoundResult[]>([]);

  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [hitFlash, setHitFlash] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const hitsRef        = useRef<number[]>([]);
  const goTimeRef      = useRef<number>(0);
  const patternRef     = useRef<number[]>([]);
  const expectedTsRef  = useRef<number[]>([]);
  const isReprodRef    = useRef(false);
  const timeoutsRef    = useRef<ReturnType<typeof setTimeout>[]>([]);
  const gameStartRef   = useRef<number>(0);

  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
  };

  const currentPattern = PATTERNS[Math.min(ronda, PATTERNS.length - 1)];
  const numBeats = currentPattern.length + 1;

  // ── Play the reference pattern ────────────────────────────────────────────

  const playPattern = useCallback(() => {
    setFase('escuchando');
    clearAllTimeouts();
    setActiveBeat(null);

    const pattern = PATTERNS[Math.min(ronda, PATTERNS.length - 1)];
    patternRef.current = pattern;
    const beats = buildBeatTimestamps(pattern);

    beats.forEach((t, i) => {
      timeoutsRef.current.push(
        setTimeout(() => { setActiveBeat(i); playTick(); }, t)
      );
      timeoutsRef.current.push(
        setTimeout(() => { setActiveBeat(null); }, t + BEAT_DURATION_MS)
      );
    });

    const totalDuration = beats[beats.length - 1] + BEAT_DURATION_MS + 600;
    timeoutsRef.current.push(
      setTimeout(() => { setFase('listo'); startCountdown(pattern); }, totalDuration)
    );
  }, [ronda]);

  // ── Countdown ────────────────────────────────────────────────────────────

  const startCountdown = (pattern: number[]) => {
    setCountdown(3);
    const t1 = setTimeout(() => setCountdown(2), 1000);
    const t2 = setTimeout(() => setCountdown(1), 2000);
    const t3 = setTimeout(() => { setCountdown(null); beginReproduction(pattern); }, 3000);
    timeoutsRef.current.push(t1, t2, t3);
  };

  // ── Begin reproduction ────────────────────────────────────────────────────

  const beginReproduction = (pattern: number[]) => {
    hitsRef.current = [];
    goTimeRef.current = performance.now();
    patternRef.current = pattern;
    expectedTsRef.current = buildBeatTimestamps(pattern);
    isReprodRef.current = true;
    setFase('reproduciendo');

    const totalExpected = expectedTsRef.current[expectedTsRef.current.length - 1];
    timeoutsRef.current.push(
      setTimeout(() => { if (isReprodRef.current) finishRound(); }, totalExpected + 1500)
    );
  };

  // ── Register a hit ────────────────────────────────────────────────────────

  const registerHit = useCallback(() => {
    if (fase !== 'reproduciendo' || !isReprodRef.current) return;
    const now = performance.now();
    hitsRef.current.push(now);
    setHitFlash(true);
    setTimeout(() => setHitFlash(false), 120);
    if (hitsRef.current.length >= numBeats) {
      isReprodRef.current = false;
      setTimeout(finishRound, 300);
    }
  }, [fase, numBeats]);

  // ── Keyboard ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); registerHit(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [registerHit]);

  // ── Finish round ──────────────────────────────────────────────────────────

  const finishRound = () => {
    isReprodRef.current = false;
    clearAllTimeouts();

    const expected = expectedTsRef.current;
    const hits = [...hitsRef.current];
    const startRef = goTimeRef.current;

    const { desfases, erroresRitmo, latenciaInicio, precision } = calcRoundScore(expected, hits, startRef);

    const resultado: RoundResult = {
      ronda:           ronda + 1,
      patronBPM:       patternRef.current,
      golpesEsperados: expected.length,
      golpesDados:     hits.length,
      desfases,
      erroresRitmo,
      latenciaInicio,
      precision,
    };

    setResultados(prev => {
      const nuevos = [...prev, resultado];
      if (ronda + 1 >= TOTAL_ROUNDS) {
        setFase('fin');
        const avgPrec    = Math.round(nuevos.reduce((s, r) => s + r.precision, 0) / nuevos.length);
        const avgLatency = Math.round(nuevos.reduce((s, r) => s + Math.abs(r.latenciaInicio), 0) / nuevos.length);
        setTimeout(() => {
          onGameComplete({
            numErrors: nuevos.filter(r => r.precision < 70).length,
            duration:  Date.now() - gameStartRef.current,
            detail: [
              {
                gameType:            'rhythmMemory' as const,
                totalAnswers:        nuevos.length,
                correctAnswers:      nuevos.filter(r => r.precision >= 70).length,
                accuracy:            avgPrec,
                averageResponseTime: avgLatency,
                detailedResults:     nuevos,
              }
            ],
          });
        }, 0);
      } else {
        setTimeout(() => { setRonda(r => r + 1); }, 800);
      }
      return nuevos;
    });
  };

  // ── Start new round when ronda changes ───────────────────────────────────

  useEffect(() => {
    if (fase === 'instrucciones' || fase === 'fin') return;
    const t = setTimeout(() => playPattern(), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ronda]);

  // ── Web Audio tick ────────────────────────────────────────────────────────

  const playTick = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.13);
    } catch (_) {}
  };

  const empezarJuego = () => {
    gameStartRef.current = Date.now();
    setRonda(0);
    setResultados([]);
    playPattern();
  };

  // ─── Complexity label ─────────────────────────────────────────────────────

  const complexityLabel = ronda < 3 ? 'Simple' : ronda < 6 ? 'Moderado' : ronda < 8 ? 'Avanzado' : 'Complejo';
  const complexityVariant: 'green' | 'blue' | 'yellow' | 'red' =
    ronda < 3 ? 'green' : ronda < 6 ? 'blue' : ronda < 8 ? 'yellow' : 'red';

  // ─── Beat dot grid ────────────────────────────────────────────────────────

  const BeatDots = ({ highlighted }: { highlighted: number | null }) => (
    <div className="flex items-center justify-center gap-3 flex-wrap">
      {Array.from({ length: numBeats }).map((_, i) => (
        <div
          key={i}
          className={[
            'w-8 h-8 rounded-full border-2 transition-all duration-75',
            highlighted === i
              ? 'bg-brand-primary border-brand-primary scale-125 shadow-[0_0_12px_rgba(93,68,166,0.7)]'
              : 'bg-bg-card border-border-line',
          ].join(' ')}
        />
      ))}
    </div>
  );

  // ─── RENDER ───────────────────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Eco Rítmico</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Escucha el patrón de golpes y reprodúcelo pulsando <strong>Espacio</strong>, <strong>Enter</strong> o el botón en pantalla.
          </p>
        </div>
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Music2 className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Golpes</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">3–7</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Activity className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Dificultad</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">↑</span>
          </Card>
        </div>
        <Card className="w-full max-w-sm">
          <p className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Cómo jugar</p>
          <ol className="text-sm text-text-body font-sans space-y-1 list-decimal list-inside">
            <li>Escucha el patrón de golpes (puntos iluminados)</li>
            <li>Cuenta 3 segundos y reprodúcelo</li>
            <li>Usa <kbd className="bg-border-line rounded px-1 text-xs">Espacio</kbd> / <kbd className="bg-border-line rounded px-1 text-xs">↵</kbd> o el botón</li>
          </ol>
        </Card>
        <Button onClick={empezarJuego} className="px-8 h-11 text-base">Comenzar juego</Button>
      </div>
    );
  }

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <span className="text-5xl">🎵</span>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex justify-between items-center">
        <Badge label={`Ronda ${ronda + 1} / ${TOTAL_ROUNDS}`} variant="blue" withDot={false} className="h-7 px-3 text-sm font-semibold" />
        <Badge label={complexityLabel} variant={complexityVariant} withDot className="h-7 px-3 text-sm font-semibold" />
      </div>
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div className="h-full bg-brand-primary rounded-full transition-all duration-500 ease-out" style={{ width: `${(ronda / TOTAL_ROUNDS) * 100}%` }} />
      </div>
      <Card className="w-full items-center justify-center py-8 gap-6 min-h-56">
        <div className="flex items-center gap-2 text-brand-primary">
          {fase === 'escuchando'    && <><Ear      className="w-5 h-5 animate-pulse" /><span className="text-sm font-semibold font-sans">Escucha el patrón…</span></>}
          {fase === 'listo'         && <><Timer    className="w-5 h-5" /><span className="text-sm font-semibold font-sans">Prepárate… {countdown}</span></>}
          {fase === 'reproduciendo' && <><Activity className="w-5 h-5 animate-pulse text-state-success" /><span className="text-sm font-semibold font-sans text-state-success">¡Ahora tú!</span></>}
        </div>
        <BeatDots highlighted={fase === 'escuchando' ? activeBeat : null} />
        {fase === 'reproduciendo' && (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center gap-2 text-text-muted text-xs font-sans">
              <span>{hitsRef.current.length} / {numBeats} golpes</span>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {Array.from({ length: numBeats }).map((_, i) => (
                <div key={i} className={['w-5 h-5 rounded-full border-2 transition-all duration-100', i < hitsRef.current.length ? 'bg-state-success border-state-success' : 'bg-bg-card border-border-line'].join(' ')} />
              ))}
            </div>
          </div>
        )}
        {fase === 'listo' && countdown !== null && (
          <span key={countdown} className="text-6xl font-bold text-brand-primary font-sans" style={{ animation: 'countPop 0.4s ease-out' }}>{countdown}</span>
        )}
      </Card>
      <button
        onPointerDown={registerHit}
        disabled={fase !== 'reproduciendo'}
        className={['w-full rounded-xl border-2 py-8 text-lg font-bold font-sans', 'transition-all duration-100 select-none focus:outline-2 focus:outline-brand-primary',
          fase === 'reproduciendo'
            ? hitFlash ? 'bg-brand-primary border-brand-primary text-white scale-[0.97] shadow-lg' : 'bg-brand-surface border-brand-primary text-brand-primary hover:bg-brand-primary/10 active:scale-[0.97] cursor-pointer'
            : 'bg-bg-card border-border-line text-text-muted cursor-not-allowed opacity-50',
        ].join(' ')}
      >
        {fase === 'escuchando'    && '👂 Escuchando…'}
        {fase === 'listo'         && '⏳ Prepárate…'}
        {fase === 'reproduciendo' && (hitFlash ? '●' : '○  Pulsar aquí  ○')}
      </button>
      <p className="text-center text-xs text-text-muted font-sans">
        También puedes pulsar <kbd className="bg-border-line rounded px-1">Espacio</kbd> o <kbd className="bg-border-line rounded px-1">↵</kbd>
      </p>
      <style>{`@keyframes countPop { 0% { transform: scale(1.6); opacity: 0.3; } 100% { transform: scale(1); opacity: 1; } }`}</style>
    </div>
  );
};

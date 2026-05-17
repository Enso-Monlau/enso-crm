import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Timer, Target, Repeat, Eye, Trophy } from 'lucide-react';
import { VisualAttentionResult } from '../../../../schemas/gameSchemas';

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 20;
const DISPLAY_TIME_MS = 1200; // ms que el estímulo permanece visible (se reduce con dificultad)
const INTER_STIMULUS_MS = 600; // pausa entre estímulos

// Estímulo objetivo: círculo azul
const TARGET = { shape: 'circle', color: '#3b82f6' };

type Shape = 'circle' | 'square' | 'triangle';

interface Stimulus {
  shape: Shape;
  color: string;
  isTarget: boolean;
}

interface RoundResult {
  ronda: number;
  isTarget: boolean;
  respondio: boolean;
  tiempoReaccion: number | null; // null si no respondió o si era distractor
  omision: boolean;    // era target y no respondió
  comision: boolean;   // era distractor y respondió
  correcto: boolean;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    omisiones: number;
    comisiones: number;
    fatigaAtencional: number; // diferencia de aciertos primera-segunda mitad (positivo = fatiga)
  };
  detailedResults: RoundResult[];
}

interface VisualAttentionProps {
onGameComplete: (result: VisualAttentionResult) => void;
}

// ─── Distractors config ───────────────────────────────────────────────────────

const DISTRACTOR_COLORS = ['#ef4444', '#22c55e', '#f97316', '#a855f7', '#ec4899', '#14b8a6'];
const DISTRACTOR_SHAPES: Shape[] = ['square', 'triangle', 'circle'];

function getDistractor(): Stimulus {
  // Puede ser círculo de otro color, o cualquier forma azul → ambos son distractores
  const rand = Math.random();
  if (rand < 0.4) {
    // Círculo de otro color
    const color = DISTRACTOR_COLORS[Math.floor(Math.random() * DISTRACTOR_COLORS.length)];
    return { shape: 'circle', color, isTarget: false };
  } else if (rand < 0.7) {
    // Forma azul que no es círculo
    const shape = ['square', 'triangle'][Math.floor(Math.random() * 2)] as Shape;
    return { shape, color: '#3b82f6', isTarget: false };
  } else {
    // Forma y color aleatorio
    const shape = DISTRACTOR_SHAPES[Math.floor(Math.random() * DISTRACTOR_SHAPES.length)];
    const color = DISTRACTOR_COLORS[Math.floor(Math.random() * DISTRACTOR_COLORS.length)];
    return { shape, color, isTarget: false };
  }
}

function generateSequence(): Stimulus[] {
  const sequence: Stimulus[] = [];
  // ~35% de probabilidad de que sea target en cada ronda
  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    if (Math.random() < 0.35) {
      sequence.push({ ...TARGET, isTarget: true });
    } else {
      sequence.push(getDistractor());
    }
  }
  return sequence;
}

// ─── SVG Shapes ──────────────────────────────────────────────────────────────

function ShapeSVG({ shape, color, size = 100 }: { shape: Shape; color: string; size?: number }) {
  if (shape === 'circle') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="44" fill={color} />
      </svg>
    );
  }
  if (shape === 'square') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100">
        <rect x="8" y="8" width="84" height="84" rx="6" fill={color} />
      </svg>
    );
  }
  // triangle
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <polygon points="50,6 96,94 4,94" fill={color} />
    </svg>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export const VisualAttention: React.FC<VisualAttentionProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [rondaActual, setRondaActual] = useState(0);
  const [stimulusVisible, setStimulusVisible] = useState(false);
  const [stimulusActual, setStimulusActual] = useState<Stimulus | null>(null);
  const [feedback, setFeedback] = useState<'correcto' | 'error' | null>(null);
  const [resultados, setResultados] = useState<RoundResult[]>([]);
  const [esperandoInput, setEsperandoInput] = useState(false);

  const secuenciaRef = useRef<Stimulus[]>([]);
  const rondaRef = useRef(0);
  const tiempoInicioRef = useRef<number>(0);
  const respondioRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultadosRef = useRef<RoundResult[]>([]);
  const gameStartRef = useRef<number>(0);

  useEffect(() => { resultadosRef.current = resultados; }, [resultados]);

  const limpiarTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const terminarJuego = useCallback((resultadosFinales: RoundResult[]) => {
    setFase('fin');
    const correctos = resultadosFinales.filter(r => r.correcto).length;
    const omisiones = resultadosFinales.filter(r => r.omision).length;
    const comisiones = resultadosFinales.filter(r => r.comision).length;

    // Fatiga: comparar primera mitad vs segunda mitad
    const mitad = Math.floor(resultadosFinales.length / 2);
    const primeraM = resultadosFinales.slice(0, mitad).filter(r => r.correcto).length;
    const segundaM = resultadosFinales.slice(mitad).filter(r => r.correcto).length;
    const caida = primeraM - segundaM;
    const fatigaAtencional = caida; // índice numérico: diferencia de aciertos primera-segunda mitad

    const tiemposReaccion = resultadosFinales
      .filter(r => r.tiempoReaccion !== null)
      .map(r => r.tiempoReaccion as number);
    const avgRT = tiemposReaccion.length > 0
      ? Math.round(tiemposReaccion.reduce((a, b) => a + b, 0) / tiemposReaccion.length)
      : 0;

    setTimeout(() => {
      onGameComplete({
        numErrors: omisiones + comisiones,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType: 'visualattention',
            totalAnswers: resultadosFinales.length,
            correctAnswers: correctos,
            accuracy: Math.round((correctos / resultadosFinales.length) * 100),
            averageResponseTime: avgRT,
            omisiones,
            comisiones,
            fatigaAtencional,
            detailedResults: resultadosFinales,
          }
        ],
      });
    }, 0);
  }, [onGameComplete]);

  const mostrarSiguienteEstimulo = useCallback((indice: number) => {
    if (indice >= TOTAL_ROUNDS) {
      terminarJuego(resultadosRef.current);
      return;
    }

    setRondaActual(indice);
    rondaRef.current = indice;
    respondioRef.current = false;

    const estimulo = secuenciaRef.current[indice];
    setStimulusActual(estimulo);
    setStimulusVisible(true);
    setEsperandoInput(true);
    setFeedback(null);
    tiempoInicioRef.current = Date.now();

    // Calcular tiempo display (se reduce con dificultad progresiva)
    const dificultad = Math.floor(indice / 5); // 0-3
    const displayTime = DISPLAY_TIME_MS - dificultad * 150; // 1200 → 750

    timeoutRef.current = setTimeout(() => {
      setStimulusVisible(false);
      setEsperandoInput(false);

      // Si no respondió
      if (!respondioRef.current) {
        const omision = estimulo.isTarget;
        const nuevoResultado: RoundResult = {
          ronda: indice + 1,
          isTarget: estimulo.isTarget,
          respondio: false,
          tiempoReaccion: null,
          omision,
          comision: false,
          correcto: !estimulo.isTarget, // correcto = no responder a distractor
        };
        setResultados(prev => {
          const nuevos = [...prev, nuevoResultado];
          resultadosRef.current = nuevos;
          return nuevos;
        });
      }

      // Siguiente estímulo tras pausa
      timeoutRef.current = setTimeout(() => {
        mostrarSiguienteEstimulo(indice + 1);
      }, INTER_STIMULUS_MS);
    }, displayTime);
  }, [terminarJuego]);

  const empezarJuego = () => {
    secuenciaRef.current = generateSequence();
    setResultados([]);
    resultadosRef.current = [];
    gameStartRef.current = Date.now();
    setFase('jugando');
    setTimeout(() => mostrarSiguienteEstimulo(0), 500);
  };

  const handleResponder = () => {
    if (!esperandoInput || respondioRef.current) return;

    respondioRef.current = true;
    limpiarTimeout();

    const rt = Date.now() - tiempoInicioRef.current;
    const estimulo = secuenciaRef.current[rondaRef.current];
    const esCorrecta = estimulo.isTarget;

    setFeedback(esCorrecta ? 'correcto' : 'error');
    setStimulusVisible(false);
    setEsperandoInput(false);

    const nuevoResultado: RoundResult = {
      ronda: rondaRef.current + 1,
      isTarget: estimulo.isTarget,
      respondio: true,
      tiempoReaccion: esCorrecta ? rt : null,
      omision: false,
      comision: !esCorrecta,
      correcto: esCorrecta,
    };

    setResultados(prev => {
      const nuevos = [...prev, nuevoResultado];
      resultadosRef.current = nuevos;
      return nuevos;
    });

    timeoutRef.current = setTimeout(() => {
      setFeedback(null);
      mostrarSiguienteEstimulo(rondaRef.current + 1);
    }, 400);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && fase === 'jugando') {
        e.preventDefault();
        handleResponder();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [fase, esperandoInput]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => limpiarTimeout(), []);

  // Estadísticas en tiempo real
  const aciertos = resultados.filter(r => r.correcto).length;
  const omisiones = resultados.filter(r => r.omision).length;
  const comisiones = resultados.filter(r => r.comision).length;

  // ── RENDER: Instrucciones ─────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Atención Selectiva Visual</h2>
          <p className="text-text-body text-sm font-sans">
            Aparecerán figuras de colores una a una. Pulsa el botón (o la barra espaciadora){' '}
            <strong>solo</strong> cuando veas un{' '}
            <span className="font-semibold text-blue-500">círculo azul</span>.
            Ignora todas las demás figuras.
          </p>
        </div>

        {/* Target preview */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs text-text-muted uppercase tracking-widest font-sans font-medium">
            Tu objetivo
          </span>
          <div className="p-4 bg-brand-surface rounded-2xl border-2 border-brand-primary/30">
            <ShapeSVG shape="circle" color="#3b82f6" size={72} />
          </div>
          <span className="text-sm font-semibold text-brand-primary font-sans">Círculo azul → ¡Pulsa!</span>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Figuras</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Velocidad</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">Variable</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Objetivo</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">1 figura</span>
          </Card>
        </div>

        <Button onClick={empezarJuego} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Fin ───────────────────────────────────────────────────────────

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Jugando ───────────────────────────────────────────────────────

  const progreso = (rondaActual / TOTAL_ROUNDS) * 100;

  return (
    <div className="flex flex-col gap-4 p-4 select-none">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Figura ${rondaActual + 1} / ${TOTAL_ROUNDS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex gap-2">
          <Badge
            label={`${aciertos} correctas`}
            variant="green"
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
          {comisiones > 0 && (
            <Badge
              label={`${comisiones} errores`}
              variant="red"
              withDot={false}
              className="h-7 px-3 text-sm font-semibold"
            />
          )}
        </div>
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-linear"
          style={{ width: `${progreso}%` }}
        />
      </div>

      {/* Stimulus area */}
      <Card
        className="w-full items-center justify-center cursor-pointer active:scale-[0.98] transition-transform relative overflow-hidden"
        onClick={handleResponder}
      >
        <div
          className="flex flex-col items-center justify-center gap-4 py-10 w-full"
          style={{ minHeight: 220 }}
        >
          {/* Shape */}
          <div
            className={[
              'transition-all duration-150',
              stimulusVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-75',
              feedback === 'correcto' ? 'drop-shadow-[0_0_12px_rgba(22,163,74,0.6)]' : '',
              feedback === 'error' ? 'drop-shadow-[0_0_12px_rgba(220,38,38,0.6)]' : '',
            ].join(' ')}
          >
            {stimulusActual && (
              <ShapeSVG shape={stimulusActual.shape} color={stimulusActual.color} size={100} />
            )}
            {!stimulusActual && !stimulusVisible && (
              <div className="w-24 h-24 flex items-center justify-center">
                <span className="text-text-muted text-xs font-sans">…</span>
              </div>
            )}
          </div>

          {/* Feedback label */}
          {feedback && (
            <span
              className={[
                'text-sm font-bold font-sans animate-pulse',
                feedback === 'correcto' ? 'text-state-success' : 'text-state-error',
              ].join(' ')}
            >
              {feedback === 'correcto' ? '¡Correcto!' : 'Era un distractor'}
            </span>
          )}

          {!feedback && !stimulusVisible && (
            <span className="text-text-muted text-xs font-sans">Prepárate…</span>
          )}
        </div>
      </Card>

      {/* Hint */}
      <p className="text-center text-xs text-text-muted font-sans">
        Pulsa el botón <strong>solo si ves un círculo azul</strong> · También puedes usar la barra espaciadora
      </p>

      {/* Big respond button */}
      <div className="pt-1 flex justify-center">
        <Button
          onClick={handleResponder}
          disabled={!esperandoInput}
          className="min-w-48 h-14 text-base"
          icon={<Eye className="w-5 h-5" />}
        >
          ¡Es el círculo azul!
        </Button>
      </div>

      {/* Live stats */}
      <div className="flex justify-center gap-4 pt-1">
        <span className="text-xs text-text-muted font-sans">
          Omisiones: <span className="font-semibold text-state-warning">{omisiones}</span>
        </span>
        <span className="text-xs text-text-muted font-sans">
          Comisiones: <span className="font-semibold text-state-error">{comisiones}</span>
        </span>
      </div>

    </div>
  );
};

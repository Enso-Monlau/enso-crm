import React, { useState, useEffect, useRef } from 'react';
import { Box, Timer, Target, ArrowRight, Repeat, RotateCcw } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 6;
const TIME_PER_ROUND = 30;
const OPTIONS_PER_ROUND = 4;

// ─── Types ───────────────────────────────────────────────────────────────────

interface CubeFaces {
  top: string;
  bottom: string;
  front: string;
  back: string;
  left: string;
  right: string;
}

interface CubeOption {
  id: string;
  rotX: number;
  rotY: number;
  rotZ: number;
  isCorrect: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface RoundResult {
  roundIndex: number;
  correct: boolean;
  responseTime: number;
  difficulty: 'easy' | 'medium' | 'hard';
  rotationAngle: number;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
  };
  detailedResults: RoundResult[];
}

interface Cube3DProps {
  onGameComplete: (result: GameSummary) => void;
}

// ─── Cube face color sets ────────────────────────────────────────────────────

const FACE_SETS: CubeFaces[] = [
  { top: '#ef4444', bottom: '#f97316', front: '#3b82f6', back: '#8b5cf6', left: '#22c55e', right: '#eab308' },
  { top: '#06b6d4', bottom: '#f43f5e', front: '#a855f7', back: '#84cc16', left: '#f59e0b', right: '#14b8a6' },
  { top: '#6366f1', bottom: '#ec4899', front: '#10b981', back: '#f97316', left: '#0ea5e9', right: '#fbbf24' },
];

// ─── Round configurations (rotX, rotY, rotZ for model; difficulty) ────────────

const ROUND_CONFIGS = [
  { modelRot: { x: 15,  y: 25,  z: 0  }, correctRot: { x: 15,  y: 85,  z: 0  }, difficulty: 'easy'   as const, label: '90° Y'   },
  { modelRot: { x: 10,  y: 20,  z: 0  }, correctRot: { x: 10,  y: 110, z: 0  }, difficulty: 'easy'   as const, label: '90° Y'   },
  { modelRot: { x: 15,  y: 25,  z: 0  }, correctRot: { x: 105, y: 25,  z: 0  }, difficulty: 'medium' as const, label: '90° X'   },
  { modelRot: { x: 20,  y: 30,  z: 0  }, correctRot: { x: 110, y: 30,  z: 0  }, difficulty: 'medium' as const, label: '90° X'   },
  { modelRot: { x: 15,  y: 25,  z: 0  }, correctRot: { x: 195, y: 115, z: 0  }, difficulty: 'hard'   as const, label: '180°'    },
  { modelRot: { x: 10,  y: 20,  z: 5  }, correctRot: { x: 100, y: 110, z: 5  }, difficulty: 'hard'   as const, label: 'Complejo' },
];

// ─── Wrong rotation offsets ───────────────────────────────────────────────────

const WRONG_OFFSETS = [
  { x: 0,   y: 45,  z: 0  },
  { x: 45,  y: 0,   z: 0  },
  { x: 0,   y: -45, z: 0  },
  { x: -45, y: 0,   z: 0  },
  { x: 90,  y: 45,  z: 0  },
  { x: 0,   y: 90,  z: 45 },
];

// ─── CSS Cube Component ───────────────────────────────────────────────────────

interface CubeProps {
  faces: CubeFaces;
  rotX: number;
  rotY: number;
  rotZ?: number;
  size?: number;
}

const CubeDisplay: React.FC<CubeProps> = ({ faces, rotX, rotY, rotZ = 0, size = 80 }) => {
  const half = size / 2;

  const faceStyle = (color: string, transform: string): React.CSSProperties => ({
    position: 'absolute',
    width: size,
    height: size,
    background: color,
    border: '2px solid rgba(0,0,0,0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: size * 0.25,
    fontWeight: 'bold',
    color: 'rgba(255,255,255,0.9)',
    transform,
    backfaceVisibility: 'hidden',
  });

  return (
    <div style={{
      width: size,
      height: size,
      position: 'relative',
      transformStyle: 'preserve-3d',
      transform: `rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
      transition: 'transform 0.4s ease',
    }}>
      {/* Front */}
      <div style={faceStyle(faces.front, `translateZ(${half}px)`)} />
      {/* Back */}
      <div style={faceStyle(faces.back, `rotateY(180deg) translateZ(${half}px)`)} />
      {/* Left */}
      <div style={faceStyle(faces.left, `rotateY(-90deg) translateZ(${half}px)`)} />
      {/* Right */}
      <div style={faceStyle(faces.right, `rotateY(90deg) translateZ(${half}px)`)} />
      {/* Top */}
      <div style={faceStyle(faces.top, `rotateX(90deg) translateZ(${half}px)`)} />
      {/* Bottom */}
      <div style={faceStyle(faces.bottom, `rotateX(-90deg) translateZ(${half}px)`)} />
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const Cube3D: React.FC<Cube3DProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'feedback' | 'fin'>('instrucciones');
  const [ronda, setRonda] = useState(0);
  const [options, setOptions] = useState<CubeOption[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tiempo, setTiempo] = useState(TIME_PER_ROUND);
  const [resultados, setResultados] = useState<RoundResult[]>([]);
  const [feedbackCorrect, setFeedbackCorrect] = useState<boolean | null>(null);

  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const tiempoRef   = useRef(TIME_PER_ROUND);

  // Keep ref in sync
  useEffect(() => { tiempoRef.current = tiempo; }, [tiempo]);

  const currentConfig = ROUND_CONFIGS[ronda % ROUND_CONFIGS.length];
  const currentFaces  = FACE_SETS[ronda % FACE_SETS.length];

  // ── Generate options ────────────────────────────────────────────────────────

  const generarOpciones = (rondaIndex: number): CubeOption[] => {
    const cfg = ROUND_CONFIGS[rondaIndex % ROUND_CONFIGS.length];
    const correct: CubeOption = {
      id: 'correct',
      rotX: cfg.correctRot.x,
      rotY: cfg.correctRot.y,
      rotZ: 0,
      isCorrect: true,
      difficulty: cfg.difficulty,
    };

    // Pick 3 wrong offsets (shuffle and take first 3)
    const shuffledOffsets = [...WRONG_OFFSETS].sort(() => Math.random() - 0.5).slice(0, OPTIONS_PER_ROUND - 1);
    const wrongs: CubeOption[] = shuffledOffsets.map((off, i) => ({
      id: `wrong-${i}`,
      rotX: cfg.correctRot.x + off.x,
      rotY: cfg.correctRot.y + off.y,
      rotZ: off.z,
      isCorrect: false,
      difficulty: cfg.difficulty,
    }));

    return [...[correct, ...wrongs]].sort(() => Math.random() - 0.5);
  };

  // ── Timer ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (fase !== 'jugando') return;

    startTimeRef.current = Date.now();
    setTiempo(TIME_PER_ROUND);

    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current!);
  }, [ronda, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ────────────────────────────────────────────────────────────────

  const empezarJuego = () => {
    setRonda(0);
    setResultados([]);
    setOptions(generarOpciones(0));
    setSelectedId(null);
    setFase('jugando');
  };

  const handleTimeout = () => {
    clearInterval(timerRef.current!);
    const resultado: RoundResult = {
      roundIndex:   rondaRef.current,
      correct:      false,
      responseTime: TIME_PER_ROUND * 1000,
      difficulty:   ROUND_CONFIGS[rondaRef.current % ROUND_CONFIGS.length].difficulty,
      rotationAngle: 90,
    };
    procesarResultado(resultado, null);
  };

  const rondaRef = useRef(0);
  useEffect(() => { rondaRef.current = ronda; }, [ronda]);

  const handleSelect = (option: CubeOption) => {
    if (selectedId !== null) return;
    clearInterval(timerRef.current!);

    const responseTime = Date.now() - startTimeRef.current;
    setSelectedId(option.id);
    setFeedbackCorrect(option.isCorrect);

    const resultado: RoundResult = {
      roundIndex:    ronda,
      correct:       option.isCorrect,
      responseTime,
      difficulty:    option.difficulty,
      rotationAngle: 90,
    };
    procesarResultado(resultado, option.id);
  };

  const procesarResultado = (resultado: RoundResult, _selId: string | null) => {
    const nuevos = [...resultados, resultado];
    setResultados(nuevos);
    setFase('feedback');

    setTimeout(() => {
      const nextRonda = ronda + 1;
      if (nextRonda >= TOTAL_ROUNDS) {
        setFase('fin');
        setTimeout(() => {
          const aciertos = nuevos.filter(r => r.correct).length;
          const avgTime  = Math.round(nuevos.reduce((s, r) => s + r.responseTime, 0) / nuevos.length);
          onGameComplete({
            gameType: 'cube3d',
            summary: {
              totalAnswers:        nuevos.length,
              correctAnswers:      aciertos,
              accuracy:            Math.round((aciertos / nuevos.length) * 100),
              averageResponseTime: avgTime,
            },
            detailedResults: nuevos,
          });
        }, 100);
      } else {
        setRonda(nextRonda);
        setOptions(generarOpciones(nextRonda));
        setSelectedId(null);
        setFeedbackCorrect(null);
        setFase('jugando');
      }
    }, 1200);
  };

  // ── Timer color ─────────────────────────────────────────────────────────────

  const timerVariant = tiempo <= 8 ? 'red' : tiempo <= 15 ? 'yellow' : 'blue';

  const difficultyVariant: Record<string, 'green' | 'yellow' | 'red'> = {
    easy:   'green',
    medium: 'yellow',
    hard:   'red',
  };
  const difficultyLabel: Record<string, string> = {
    easy:   'Fácil',
    medium: 'Medio',
    hard:   'Difícil',
  };

  // ── RENDER: Instrucciones ───────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Cubo 3D</h2>
          <p className="text-text-body text-sm font-sans max-w-sm">
            Observa el cubo modelo y elige cuál de las opciones muestra{' '}
            <strong className="text-text-main">el mismo cubo rotado</strong>. Fíjate bien en los colores de cada cara.
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Tiempo</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIME_PER_ROUND}s</span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Opciones</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{OPTIONS_PER_ROUND}</span>
          </Card>
        </div>

        {/* Preview cube */}
        <div className="flex flex-col items-center gap-3">
          <p className="text-xs text-text-muted font-sans uppercase tracking-wide">Así se ve un cubo</p>
          <div style={{ perspective: '400px', perspectiveOrigin: 'center center' }}>
            <CubeDisplay
              faces={FACE_SETS[0]}
              rotX={20}
              rotY={30}
              size={80}
            />
          </div>
        </div>

        {/* Tip */}
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body max-w-sm text-center">
          <Box className="w-4 h-4 text-brand-primary shrink-0" />
          <span>Fíjate en qué color está en cada cara: arriba, abajo, delante…</span>
        </div>

        <Button onClick={empezarJuego} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Fin ─────────────────────────────────────────────────────────────

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <span className="text-5xl">🎉</span>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Prueba completada!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Jugando / Feedback ──────────────────────────────────────────────

  const isDisabled = fase === 'feedback';

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header bar */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Ronda ${ronda + 1} / ${TOTAL_ROUNDS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <Badge
          label={`${tiempo}s`}
          variant={timerVariant}
          withDot={false}
          className="h-7 px-3 text-sm font-semibold tabular-nums"
        />
        <Badge
          label={difficultyLabel[currentConfig.difficulty]}
          variant={difficultyVariant[currentConfig.difficulty]}
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(tiempo / TIME_PER_ROUND) * 100}%` }}
        />
      </div>

      {/* Model cube */}
      <div className="flex flex-col items-center gap-2 px-4 py-5 rounded-lg bg-brand-surface border border-brand-primary/20">
        <p className="text-xs text-text-muted uppercase tracking-wide font-sans font-medium">Cubo modelo</p>
        <div style={{ perspective: '500px', perspectiveOrigin: 'center center' }}>
          <CubeDisplay
            faces={currentFaces}
            rotX={currentConfig.modelRot.x}
            rotY={currentConfig.modelRot.y}
            size={90}
          />
        </div>
        <p className="text-xs text-text-body font-sans mt-1">
          ¿Cuál de las opciones es <strong>este mismo cubo</strong> girado?
        </p>
      </div>

      {/* Options grid */}
      <div className="grid grid-cols-2 gap-3">
        {options.map(option => {
          const isSelected = selectedId === option.id;
          const showResult = fase === 'feedback';

          let borderClass = 'border-border-line hover:border-brand-primary/50 hover:bg-brand-surface hover:shadow-sm';
          if (showResult && option.isCorrect) {
            borderClass = 'border-state-success bg-state-success-subtle';
          } else if (showResult && isSelected && !option.isCorrect) {
            borderClass = 'border-state-error bg-state-error-subtle';
          } else if (isSelected) {
            borderClass = 'border-brand-primary bg-brand-surface';
          }

          return (
            <button
              key={option.id}
              onClick={() => handleSelect(option)}
              disabled={isDisabled}
              className={[
                'relative flex flex-col items-center justify-center gap-3 p-4 min-h-36',
                'rounded-lg border-2 transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
                'disabled:cursor-default bg-bg-card',
                borderClass,
              ].join(' ')}
            >
              <div style={{ perspective: '400px', perspectiveOrigin: 'center center' }}>
                <CubeDisplay
                  faces={currentFaces}
                  rotX={option.rotX}
                  rotY={option.rotY}
                  rotZ={option.rotZ}
                  size={70}
                />
              </div>

              {/* Feedback icon */}
              {showResult && option.isCorrect && (
                <span className="absolute top-2 right-2 text-state-success text-lg">✓</span>
              )}
              {showResult && isSelected && !option.isCorrect && (
                <span className="absolute top-2 right-2 text-state-error text-lg">✗</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback message */}
      {fase === 'feedback' && feedbackCorrect !== null && (
        <div className={[
          'text-center px-4 py-2.5 rounded-lg text-sm font-sans font-medium',
          feedbackCorrect
            ? 'bg-state-success-subtle text-state-success border border-state-success/30'
            : 'bg-state-error-subtle text-state-error border border-state-error/30',
        ].join(' ')}>
          {feedbackCorrect ? '¡Correcto! Bien identificado 🎯' : 'No era ese… La opción correcta está marcada en verde ✓'}
        </div>
      )}

      {/* Rotation hint */}
      <div className="flex items-center justify-center gap-2 text-xs text-text-muted font-sans">
        <RotateCcw className="w-3 h-3" />
        <span>Rotación: <strong className="text-text-body">{currentConfig.label}</strong></span>
      </div>

    </div>
  );
};

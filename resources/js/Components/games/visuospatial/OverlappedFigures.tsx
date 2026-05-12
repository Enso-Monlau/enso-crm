import React, { useState, useRef, useEffect, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Eye, Layers, Trophy, CheckCircle, Circle, Triangle, Square, Star, Plus, Hexagon, Diamond, ArrowRight, Lightbulb } from 'lucide-react';
import { EmbeddedFiguresResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SelectionEvent {
  figureId: string;
  correct: boolean;
  responseTime: number; // ms from scene shown
  wasFalsePositive: boolean;
}

interface SceneResult {
  sceneId: string;
  totalHidden: number;
  detected: number;
  missed: number;
  falsePositives: number;
  selections: SelectionEvent[];
  totalTime: number; // ms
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
  detailedResults: SceneResult[];
  confusionsByShape: Record<string, number>;
}

interface EmbeddedFiguresProps {
onGameComplete: (result: EmbeddedFiguresResult) => void;
}

// ─── Shape definitions ────────────────────────────────────────────────────────
// Each shape is described as an SVG path string centered around (0,0) in a 60x60 box.

type ShapeId =
  | 'circle'
  | 'triangle'
  | 'square'
  | 'star'
  | 'cross'
  | 'hexagon'
  | 'diamond'
  | 'arrow';

interface ShapeDef {
  id: ShapeId;
  label: string;
  Icon: React.ElementType;
  // Returns SVG path/shape element string given cx, cy, size
  render: (cx: number, cy: number, size: number) => string;
}

const SHAPES: ShapeDef[] = [
  {
    id: 'circle',
    label: 'Círculo',
    Icon: Circle,
    render: (cx, cy, s) =>
      `<circle cx="${cx}" cy="${cy}" r="${s * 0.45}" />`,
  },
  {
    id: 'triangle',
    label: 'Triángulo',
    Icon: Triangle,
    render: (cx, cy, s) => {
      const h = s * 0.8;
      const w = s * 0.85;
      const p = `${cx},${cy - h * 0.55} ${cx - w / 2},${cy + h * 0.45} ${cx + w / 2},${cy + h * 0.45}`;
      return `<polygon points="${p}" />`;
    },
  },
  {
    id: 'square',
    label: 'Cuadrado',
    Icon: Square,
    render: (cx, cy, s) => {
      const half = s * 0.42;
      return `<rect x="${cx - half}" y="${cy - half}" width="${s * 0.84}" height="${s * 0.84}" />`;
    },
  },
  {
    id: 'star',
    label: 'Estrella',
    Icon: Star,
    render: (cx, cy, s) => {
      const outer = s * 0.45;
      const inner = s * 0.18;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
      }
      return `<polygon points="${pts.join(' ')}" />`;
    },
  },
  {
    id: 'cross',
    label: 'Cruz',
    Icon: Plus,
    render: (cx, cy, s) => {
      const arm = s * 0.42;
      const thick = s * 0.14;
      return `<path d="M${cx - thick},${cy - arm} h${thick * 2} v${arm - thick} h${arm - thick} v${thick * 2} h${-(arm - thick)} v${arm - thick} h${-thick * 2} v${-(arm - thick)} h${-(arm - thick)} v${-thick * 2} h${arm - thick} Z" />`;
    },
  },
  {
    id: 'hexagon',
    label: 'Hexágono',
    Icon: Hexagon,
    render: (cx, cy, s) => {
      const r = s * 0.44;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
      });
      return `<polygon points="${pts.join(' ')}" />`;
    },
  },
  {
    id: 'diamond',
    label: 'Rombo',
    Icon: Diamond,
    render: (cx, cy, s) => {
      const h = s * 0.5;
      const w = s * 0.35;
      return `<polygon points="${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}" />`;
    },
  },
  {
    id: 'arrow',
    label: 'Flecha',
    Icon: ArrowRight,
    render: (cx, cy, s) => {
      const hw = s * 0.44;
      const shaft = s * 0.18;
      return `<polygon points="${cx - hw},${cy - shaft * 0.8} ${cx},${cy - shaft * 0.8} ${cx},${cy - hw * 0.7} ${cx + hw},${cy} ${cx},${cy + hw * 0.7} ${cx},${cy + shaft * 0.8} ${cx - hw},${cy + shaft * 0.8}" />`;
    },
  },
];

// ─── Scene generation ─────────────────────────────────────────────────────────

interface PlacedFigure {
  id: string;
  shapeId: ShapeId;
  cx: number;
  cy: number;
  size: number;
  rotation: number;
  opacity: number;
  isHidden: boolean; // one of the figures the student must find
}

interface Decoy {
  shapeId: ShapeId;
  cx: number;
  cy: number;
  size: number;
  rotation: number;
  opacity: number;
}

interface Scene {
  id: string;
  hiddenFigures: PlacedFigure[]; // must find these
  decoys: Decoy[];               // distractors
  answerChoices: ShapeId[];      // what's shown in the answer panel (hidden + wrong)
  correctIds: Set<ShapeId>;
}

function rnd(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SCENE_CONFIGS = [
  { hiddenCount: 2, decoyCount: 4, wrongChoices: 2 },
  { hiddenCount: 3, decoyCount: 5, wrongChoices: 2 },
  { hiddenCount: 3, decoyCount: 6, wrongChoices: 3 },
  { hiddenCount: 4, decoyCount: 6, wrongChoices: 2 },
];

function generateScene(sceneIndex: number): Scene {
  const cfg = SCENE_CONFIGS[Math.min(sceneIndex, SCENE_CONFIGS.length - 1)];
  const allShapes = shuffle([...SHAPES]);

  const hiddenShapes = allShapes.slice(0, cfg.hiddenCount);
  const wrongShapes  = allShapes.slice(cfg.hiddenCount, cfg.hiddenCount + cfg.wrongChoices);

  const allowedDecoys = allShapes.filter(s => !wrongShapes.includes(s));

  const W = 340, H = 260;
  const pad = 30;

  const hiddenFigures: PlacedFigure[] = hiddenShapes.map((shape, i) => ({
    id: `hidden-${i}`,
    shapeId: shape.id,
    cx: rnd(pad, W - pad),
    cy: rnd(pad, H - pad),
    size: rnd(46, 64),
    rotation: rnd(0, 360),
    opacity: rnd(0.18, 0.28), // subtle — blended into scene
    isHidden: true,
  }));

  const decoys: Decoy[] = Array.from({ length: cfg.decoyCount }).map(() => {
    const shape = allowedDecoys[Math.floor(Math.random() * allowedDecoys.length)];
    return {
      shapeId: shape.id,
      cx: rnd(pad, W - pad),
      cy: rnd(pad, H - pad),
      size: rnd(30, 55),
      rotation: rnd(0, 360),
      opacity: rnd(0.12, 0.22),
    };
  });

  const answerChoices = shuffle([
    ...hiddenShapes.map(s => s.id),
    ...wrongShapes.map(s => s.id),
  ]);

  return {
    id: `scene-${sceneIndex}`,
    hiddenFigures,
    decoys,
    answerChoices,
    correctIds: new Set(hiddenShapes.map(s => s.id)),
  };
}

// ─── SVG Scene renderer (returns raw SVG string) ──────────────────────────────

function buildSceneSVG(scene: Scene): string {
  const W = 340, H = 260;
  // Noise lines background
  const lines = Array.from({ length: 55 }, () => {
    const x1 = rnd(0, W), y1 = rnd(0, H);
    const x2 = x1 + rnd(-80, 80), y2 = y1 + rnd(-80, 80);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#9ca3af" stroke-width="${rnd(0.4, 1.2).toFixed(2)}" opacity="${rnd(0.1, 0.3).toFixed(2)}" />`;
  }).join('');

  const renderShape = (s: { shapeId: ShapeId; cx: number; cy: number; size: number; rotation: number; opacity: number }, fill: string) => {
    const def = SHAPES.find(sh => sh.id === s.shapeId)!;
    const shape = def.render(s.cx, s.cy, s.size);
    // Wrap in a group with transform
    return `<g transform="rotate(${s.rotation.toFixed(1)},${s.cx.toFixed(1)},${s.cy.toFixed(1)})" fill="${fill}" opacity="${s.opacity.toFixed(2)}" stroke="#1f2937" stroke-width="0.8">${shape}</g>`;
  };

  const decoysSVG = scene.decoys.map(d => renderShape(d, '#4b5563')).join('');
  const hiddenSVG = scene.hiddenFigures.map(f => renderShape(f, '#5d44a6')).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#f9fafb" rx="8"/>
    ${lines}
    ${decoysSVG}
    ${hiddenSVG}
  </svg>`;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_SCENES = 4;
const TIME_LIMIT   = 20; // seconds per scene

// ─── Component ────────────────────────────────────────────────────────────────

export const OverlappedFigures: React.FC<EmbeddedFiguresProps> = ({ onGameComplete }) => {
  const [gamePhase, setGamePhase] = useState<'instructions' | 'playing' | 'finished'>('instructions');
  const [sceneIndex, setSceneIndex]         = useState(0);
  const [scene, setScene]                   = useState<Scene | null>(null);
  const [sceneSVG, setSceneSVG]             = useState('');
  const [selected, setSelected]             = useState<Set<ShapeId>>(new Set());
  const [confirmed, setConfirmed]           = useState<Set<ShapeId>>(new Set());
  const [results, setResults]               = useState<SceneResult[]>([]);
  const [timeLeft, setTimeLeft]             = useState(TIME_LIMIT);
  const [selectionLog, setSelectionLog]     = useState<SelectionEvent[]>([]);
  const [feedbackShape, setFeedbackShape]   = useState<{ id: ShapeId; ok: boolean } | null>(null);

  const timerRef        = useRef<ReturnType<typeof setInterval> | null>(null);
  const sceneStartRef   = useRef<number>(0);
  const resultsRef      = useRef<SceneResult[]>([]);
  const sceneRef        = useRef<Scene | null>(null);
  const sceneIndexRef   = useRef(0);
  const selectionLogRef = useRef<SelectionEvent[]>([]);
  const confirmedRef    = useRef<Set<ShapeId>>(new Set());
  const gameStartRef    = useRef<number>(0);

  useEffect(() => { resultsRef.current      = results;      }, [results]);
  useEffect(() => { sceneRef.current        = scene;        }, [scene]);
  useEffect(() => { sceneIndexRef.current   = sceneIndex;   }, [sceneIndex]);
  useEffect(() => { selectionLogRef.current = selectionLog; }, [selectionLog]);
  useEffect(() => { confirmedRef.current    = confirmed;    }, [confirmed]);

  useEffect(() => () => stopTimer(), []);

  // ── Timer ─────────────────────────────────────────────────────────────────

  const stopTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const handleTimeout = useCallback(() => {
    stopTimer();
    const s = sceneRef.current;
    if (!s) return;

    const log = selectionLogRef.current;
    const detectedCorrect = log.filter(e => e.correct && !e.wasFalsePositive);

    const result: SceneResult = {
      sceneId: s.id,
      totalHidden: s.hiddenFigures.length,
      detected: detectedCorrect.length,
      missed: s.hiddenFigures.length - detectedCorrect.length,
      falsePositives: log.filter(e => e.wasFalsePositive).length,
      selections: log,
      totalTime: TIME_LIMIT * 1000,
      timeout: true,
    };

    const updated = [...resultsRef.current, result];
    setResults(updated);
    resultsRef.current = updated;
    setTimeout(() => advanceOrFinish(updated), 500);
  }, []); // eslint-disable-line

  const startTimer = () => {
    stopTimer();
    setTimeLeft(TIME_LIMIT);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { stopTimer(); handleTimeout(); return 0; }
        return t - 1;
      });
    }, 1000);
  };

  // ── Game flow ─────────────────────────────────────────────────────────────

  const loadScene = (index: number) => {
    const s = generateScene(index);
    const svg = buildSceneSVG(s);
    setScene(s);
    setSceneSVG(svg);
    setSelected(new Set());
    setConfirmed(new Set());
    setSelectionLog([]);
    selectionLogRef.current = [];
    confirmedRef.current    = new Set();
    sceneStartRef.current   = Date.now();
    startTimer();
  };

  const startGame = () => {
    setResults([]);
    setSceneIndex(0);
    gameStartRef.current = Date.now();
    setGamePhase('playing');
    setTimeout(() => loadScene(0), 50);
  };

  const advanceOrFinish = (finalResults: SceneResult[]) => {
    const next = sceneIndexRef.current + 1;
    if (next >= TOTAL_SCENES) {
      finishGame(finalResults);
    } else {
      setSceneIndex(next);
      sceneIndexRef.current = next;
      setTimeout(() => loadScene(next), 400);
    }
  };

  const handleShapeToggle = (shapeId: ShapeId) => {
    if (!scene) return;
    const isConfirmed = confirmedRef.current.has(shapeId);
    if (isConfirmed) return; // already locked in

    const elapsed     = Date.now() - sceneStartRef.current;
    const isCorrect   = scene.correctIds.has(shapeId);
    const isFP        = !isCorrect;

    const event: SelectionEvent = {
      figureId: shapeId,
      correct: isCorrect,
      responseTime: elapsed,
      wasFalsePositive: isFP,
    };

    setSelectionLog(prev => {
      const updated = [...prev, event];
      selectionLogRef.current = updated;
      return updated;
    });

    setFeedbackShape({ id: shapeId, ok: isCorrect });
    setTimeout(() => setFeedbackShape(null), 500);

    if (isCorrect) {
      setConfirmed(prev => {
        const n = new Set(prev);
        n.add(shapeId);
        confirmedRef.current = n;

        // Auto-finish scene if all found
        if (n.size === scene.hiddenFigures.length) {
          stopTimer();
          const log = selectionLogRef.current;
          const result: SceneResult = {
            sceneId: scene.id,
            totalHidden: scene.hiddenFigures.length,
            detected: n.size,
            missed: 0,
            falsePositives: log.filter(e => e.wasFalsePositive).length,
            selections: log,
            totalTime: Date.now() - sceneStartRef.current,
            timeout: false,
          };
          const updated = [...resultsRef.current, result];
          setResults(updated);
          resultsRef.current = updated;
          setTimeout(() => advanceOrFinish(updated), 700);
        }
        return n;
      });
    }

    setSelected(prev => {
      const n = new Set(prev);
      if (n.has(shapeId)) n.delete(shapeId);
      else n.add(shapeId);
      return n;
    });
  };

  const handleConfirmAndContinue = () => {
    if (!scene) return;
    stopTimer();

    const log  = selectionLogRef.current;
    const conf = confirmedRef.current;
    const result: SceneResult = {
      sceneId: scene.id,
      totalHidden: scene.hiddenFigures.length,
      detected: conf.size,
      missed: scene.hiddenFigures.length - conf.size,
      falsePositives: log.filter(e => e.wasFalsePositive).length,
      selections: log,
      totalTime: Date.now() - sceneStartRef.current,
      timeout: false,
    };
    const updated = [...resultsRef.current, result];
    setResults(updated);
    resultsRef.current = updated;
    advanceOrFinish(updated);
  };

  const finishGame = (finalResults: SceneResult[]) => {
    setGamePhase('finished');
    stopTimer();

    const confusionsByShape: Record<string, number> = {};
    for (const r of finalResults) {
      for (const sel of r.selections) {
        if (sel.wasFalsePositive) {
          confusionsByShape[sel.figureId] = (confusionsByShape[sel.figureId] ?? 0) + 1;
        }
      }
    }

    const totalHidden  = finalResults.reduce((a, r) => a + r.totalHidden, 0);
    const totalDetected = finalResults.reduce((a, r) => a + r.detected,   0);
    const totalTime     = finalResults.reduce((a, r) => a + r.totalTime,  0);

    onGameComplete({
      numErrors: totalHidden - totalDetected,
      duration: Date.now() - gameStartRef.current,
      detail: [
        {
          gameType: 'embeddedFigures',
          totalAnswers: totalHidden,
          correctAnswers: totalDetected,
          accuracy: totalHidden > 0 ? totalDetected / totalHidden : 0,
          averageResponseTime: finalResults.length > 0 ? totalTime / finalResults.length : 0,
          confusionsByShape,
          detailedResults: finalResults.map((r, i) => ({
            sceneIndex:   i,
            figureId:     r.sceneId,
            detected:     r.detected > 0,
            responseTime: r.totalTime,
          })),
        }
      ],
    });
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const timerVariant  = timeLeft <= 5 ? 'red' : timeLeft <= 10 ? 'yellow' : 'blue';
  const progressPct   = (sceneIndex / TOTAL_SCENES) * 100;
  const detectedCount = confirmed.size;
  const totalHidden   = scene?.hiddenFigures.length ?? 0;

  // ─── RENDER: Instructions ─────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Figuras Ocultas</h2>
          <p className="text-text-body text-sm font-sans max-w-sm">
            Observa la imagen compleja y encuentra las figuras geométricas escondidas en ella.
            Selecciónalas en el panel de opciones.
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-44">
            <Eye className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Objetivo</span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Detecta las figuras ocultas en la imagen
            </span>
          </Card>
          <Card className="items-center text-center min-w-44">
            <Layers className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Dificultad</span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Las escenas se vuelven más complejas
            </span>
          </Card>
        </div>

        <div className="flex items-start gap-2.5 bg-bg-app border border-border-line rounded-md px-4 py-3 max-w-md text-sm text-text-body font-sans">
          <Lightbulb className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
          <span>
            Tienes <strong>{TIME_LIMIT} segundos</strong> por escena. Las figuras están mezcladas con ruido visual.
            Toca cada figura que creas que está presente. ¡Cuidado con las trampas!
          </span>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar
        </Button>
      </div>
    );
  }

  // ─── RENDER: Finished ─────────────────────────────────────────────────────

  if (gamePhase === 'finished') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-12 h-12 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Prueba completada!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ─── RENDER: Playing ──────────────────────────────────────────────────────

  if (!scene) return null;

  return (
    <div className="flex flex-col gap-3 p-4">

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <Badge
          label={`🖼 Escena ${sceneIndex + 1} / ${TOTAL_SCENES}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex items-center gap-2">
          <Badge
            label={`✅ ${detectedCount} / ${totalHidden}`}
            variant={detectedCount === totalHidden ? 'green' : 'gray'}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold tabular-nums"
          />
          <Badge
            label={`⏱ ${timeLeft}s`}
            variant={timerVariant}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold tabular-nums"
          />
        </div>
      </div>

      {/* Timer bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / TIME_LIMIT) * 100}%` }}
        />
      </div>

      {/* Scene image */}
      <div
        className="w-full rounded-lg overflow-hidden border-2 border-border-line shadow-[0px_1px_3px_0px_rgba(0,0,0,0.25)]"
        dangerouslySetInnerHTML={{ __html: sceneSVG }}
      />

      {/* Instruction */}
      <p className="text-center text-xs text-text-muted font-sans">
        Selecciona todas las figuras que puedas ver en la imagen de arriba
      </p>

      {/* Answer choices */}
      <div className="grid grid-cols-3 gap-2">
        {scene.answerChoices.map(shapeId => {
          const def        = SHAPES.find(s => s.id === shapeId)!;
          const isConfirmed = confirmed.has(shapeId);
          const isFeedback  = feedbackShape?.id === shapeId;
          const feedbackOk  = feedbackShape?.ok;

          let cardStyle = 'border-2 border-border-line bg-bg-card hover:border-brand-primary cursor-pointer';
          if (isConfirmed)                          cardStyle = 'border-2 border-state-success bg-state-success-subtle cursor-default';
          else if (isFeedback && !feedbackOk)       cardStyle = 'border-2 border-state-error bg-state-error-subtle';
          else if (isFeedback && feedbackOk)        cardStyle = 'border-2 border-state-success bg-state-success-subtle';

          return (
            <button
              key={shapeId}
              onClick={() => handleShapeToggle(shapeId)}
              disabled={isConfirmed}
              className={[
                'flex flex-col items-center justify-center gap-1 rounded-lg py-2.5 px-2',
                'transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-brand-primary',
                cardStyle,
              ].join(' ')}
            >
              {isConfirmed
                ? <CheckCircle className="w-5 h-5 text-state-success" />
                : <def.Icon className="w-6 h-6 text-brand-primary" />
              }
              <span className={`text-xs font-medium font-sans ${isConfirmed ? 'text-state-success' : 'text-text-body'}`}>
                {def.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Continue button */}
      <Button
        variant="secondary"
        onClick={handleConfirmAndContinue}
        className="w-full mt-1"
      >
        {sceneIndex < TOTAL_SCENES - 1 ? 'Confirmar y continuar →' : 'Confirmar y terminar →'}
      </Button>

      {/* Overall progress */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};

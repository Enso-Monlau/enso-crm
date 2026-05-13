import React, { useState, useCallback, useRef, useEffect } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Hash, Shuffle, PartyPopper, Lightbulb } from 'lucide-react';
import { TrailMakingResult } from '../../../../schemas/gameSchemas';

// ─── Types ────────────────────────────────────────────────────────────────────

type NodeType  = { id: string; label: string; x: number; y: number; order: number };
type LineType  = { x1: number; y1: number; x2: number; y2: number };
type GameMode  = 'basic' | 'advanced';

interface RoundResult {
  correct: boolean;
  responseTime: number;
  response: null;
  mode: GameMode;
  errors: number;
  corrections: number;
  nodesCompleted: number;
  totalNodes: number;
  timeout: boolean;
  elapsed: number;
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
  cognitiveSwitch: number | null;
}

interface TrailMakingProps {
onGameComplete: (result: TrailMakingResult) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_CONFIG = {
  timeLimitBasic:    60,
  timeLimitAdvanced: 90,
  nodeCountBasic:    13,
  nodeCountAdvanced: 12,
};

// ─── Node generator ───────────────────────────────────────────────────────────

function generateNodes(mode: GameMode): NodeType[] {
  const count = mode === 'basic' ? GAME_CONFIG.nodeCountBasic : GAME_CONFIG.nodeCountAdvanced;
  const nodes: NodeType[] = [];
  const pad = 10;
  const placed: { x: number; y: number }[] = [];
  const minDist = mode === 'basic' ? 14 : 16;

  const labels =
    mode === 'basic'
      ? Array.from({ length: count }, (_, i) => String(i + 1))
      : Array.from({ length: count }, (_, i) => {
          const pair = Math.floor(i / 2);
          return i % 2 === 0 ? String(pair + 1) : String.fromCharCode(65 + pair);
        });

  for (let i = 0; i < count; i++) {
    let x: number, y: number, attempts = 0;
    do {
      x = pad + Math.random() * (100 - pad * 2);
      y = pad + Math.random() * (100 - pad * 2);
      attempts++;
    } while (
      attempts < 200 &&
      placed.some(p => Math.hypot(p.x - x, p.y - y) < minDist)
    );
    placed.push({ x, y });
    nodes.push({ id: `node-${i}`, label: labels[i], x, y, order: i });
  }

  return nodes;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const TrailMaking: React.FC<TrailMakingProps> = ({ onGameComplete }) => {
  const [gamePhase, setGamePhase]       = useState<'instructions' | 'playing' | 'finished'>('instructions');
  const [mode, setMode]                 = useState<GameMode>('basic');
  const [nodes, setNodes]               = useState<NodeType[]>([]);
  const [lines, setLines]               = useState<LineType[]>([]);
  const [nextOrder, setNextOrder]       = useState(0);
  const [errors, setErrors]             = useState(0);
  const [corrections, setCorrections]   = useState(0);
  const [roundStartTime, setRoundStartTime] = useState<number | null>(null);
  const [lastCorrectNode, setLastCorrectNode] = useState<NodeType | null>(null);
  const [completedNodes, setCompletedNodes]   = useState<Set<string>>(new Set());
  const [errorNodeId, setErrorNodeId]   = useState<string | null>(null);
  const [results, setResults]           = useState<RoundResult[]>([]);
  const [timeLeft, setTimeLeft]         = useState(GAME_CONFIG.timeLimitBasic);

  // Refs para callbacks sin closures stale
  const nextOrderRef       = useRef(nextOrder);
  const nodesRef           = useRef(nodes);
  const errorsRef          = useRef(errors);
  const correctionsRef     = useRef(corrections);
  const lastCorrectNodeRef = useRef(lastCorrectNode);
  const completedNodesRef  = useRef(completedNodes);
  const modeRef            = useRef(mode);
  const roundStartTimeRef  = useRef(roundStartTime);
  const resultsRef         = useRef(results);
  const timerRef           = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameStartRef       = useRef<number>(0);

  useEffect(() => { nextOrderRef.current       = nextOrder;       }, [nextOrder]);
  useEffect(() => { nodesRef.current           = nodes;           }, [nodes]);
  useEffect(() => { errorsRef.current          = errors;          }, [errors]);
  useEffect(() => { correctionsRef.current     = corrections;     }, [corrections]);
  useEffect(() => { lastCorrectNodeRef.current = lastCorrectNode; }, [lastCorrectNode]);
  useEffect(() => { completedNodesRef.current  = completedNodes;  }, [completedNodes]);
  useEffect(() => { modeRef.current            = mode;            }, [mode]);
  useEffect(() => { roundStartTimeRef.current  = roundStartTime;  }, [roundStartTime]);
  useEffect(() => { resultsRef.current         = results;         }, [results]);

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
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  // ── Game flow ──────────────────────────────────────────────────────────────

  const resetRoundState = () => {
    setLines([]);
    setNextOrder(0);
    setErrors(0);
    setCorrections(0);
    setLastCorrectNode(null);
    setCompletedNodes(new Set());
    setErrorNodeId(null);
  };

  const startGame = () => {
    setResults([]);
    gameStartRef.current = Date.now();
    setGamePhase('playing');
    startBasicRound();
  };

  const startBasicRound = () => {
    const newNodes = generateNodes('basic');
    setMode('basic');
    setNodes(newNodes);
    resetRoundState();
    const now = Date.now();
    setRoundStartTime(now);
    startTimer(GAME_CONFIG.timeLimitBasic);
  };

  const startAdvancedRound = () => {
    const newNodes = generateNodes('advanced');
    setMode('advanced');
    setNodes(newNodes);
    resetRoundState();
    const now = Date.now();
    setRoundStartTime(now);
    startTimer(GAME_CONFIG.timeLimitAdvanced);
  };

  const handleTimeout = useCallback(() => {
    const currentMode  = modeRef.current;
    const timeLimit    = currentMode === 'basic' ? GAME_CONFIG.timeLimitBasic : GAME_CONFIG.timeLimitAdvanced;

    const result: RoundResult = {
      correct: false,
      responseTime: timeLimit * 1000,
      response: null,
      mode: currentMode,
      errors: errorsRef.current,
      corrections: correctionsRef.current,
      nodesCompleted: nextOrderRef.current,
      totalNodes: nodesRef.current.length,
      timeout: true,
      elapsed: timeLimit,
    };

    setResults(prev => {
      const updated = [...prev, result];
      resultsRef.current = updated;
      if (currentMode === 'basic') {
        setTimeout(() => startAdvancedRound(), 400);
      } else {
        finishGame(updated);
      }
      return updated;
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNodeClick = (node: NodeType) => {
    if (completedNodesRef.current.has(node.id)) return;

    if (node.order === nextOrderRef.current) {
      // Nodo correcto
      const newCompleted = new Set(completedNodesRef.current);
      newCompleted.add(node.id);
      setCompletedNodes(newCompleted);

      if (lastCorrectNodeRef.current) {
        setLines(prev => [
          ...prev,
          { x1: lastCorrectNodeRef.current!.x, y1: lastCorrectNodeRef.current!.y, x2: node.x, y2: node.y },
        ]);
      }

      setLastCorrectNode(node);
      const newOrder = nextOrderRef.current + 1;
      setNextOrder(newOrder);

      if (newOrder === nodesRef.current.length) {
        const elapsed = roundStartTimeRef.current
          ? (Date.now() - roundStartTimeRef.current) / 1000
          : 0;
        stopTimer();

        const result: RoundResult = {
          correct: true,
          responseTime: elapsed * 1000,
          response: null,
          mode: modeRef.current,
          errors: errorsRef.current,
          corrections: correctionsRef.current,
          nodesCompleted: nodesRef.current.length,
          totalNodes: nodesRef.current.length,
          timeout: false,
          elapsed,
        };

        setResults(prev => {
          const updated = [...prev, result];
          resultsRef.current = updated;
          if (modeRef.current === 'basic') {
            setTimeout(() => startAdvancedRound(), 1200);
          } else {
            setTimeout(() => finishGame(updated), 1200);
          }
          return updated;
        });
      }
    } else {
      // Nodo incorrecto
      setErrors(prev => prev + 1);
      setErrorNodeId(node.id);
      setTimeout(() => setErrorNodeId(null), 600);
      if (node.order < nextOrderRef.current) {
        setCorrections(prev => prev + 1);
      }
    }
  };

  const finishGame = (finalResults: RoundResult[]) => {
    setGamePhase('finished');
    stopTimer();

    const basicResult    = finalResults[0];
    const advancedResult = finalResults[1];
    const cognitiveSwitch =
      basicResult && advancedResult
        ? (advancedResult.elapsed || 0) - (basicResult.elapsed || 0)
        : null;

    onGameComplete({
      numErrors: 2 - finalResults.filter(r => r.correct).length,
      duration: Date.now() - gameStartRef.current,
      detail: [
        {
          gameType: 'trailmaking',
          totalAnswers:        2,
          correctAnswers:      finalResults.filter(r => r.correct).length,
          accuracy:            Math.round((finalResults.filter(r => r.correct).length / 2) * 100),
          averageResponseTime: finalResults.reduce((a, r) => a + (r.responseTime ?? 0), 0) / finalResults.length,
          cognitiveSwitch: cognitiveSwitch ?? 0,
          detailedResults: finalResults.map((r, i) => ({
            trialNumber:  i + 1,
            mode:         r.mode,
            correct:      r.correct,
            responseTime: r.responseTime ?? null,
            errors:       r.errors,
            timestamp:    undefined,
          })),
        }
      ],
    });
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const currentTimeLimit = mode === 'basic' ? GAME_CONFIG.timeLimitBasic : GAME_CONFIG.timeLimitAdvanced;
  const timerVariant     = timeLeft <= 10 ? 'red' : timeLeft <= 20 ? 'yellow' : 'blue';
  const progressPct      = nodes.length > 0 ? (nextOrder / nodes.length) * 100 : 0;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Instrucciones
  // ─────────────────────────────────────────────────────────────────────────

  if (gamePhase === 'instructions') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Trail Making</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Toca los círculos en orden lo más rápido posible.
            Primero solo números, luego alternando número y letra.
            ¡Sin errores y sin parar!
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-48">
            <Hash className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Nivel 1
            </span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Conecta números del 1 al {GAME_CONFIG.nodeCountBasic} en orden
            </span>
          </Card>

          <Card className="items-center text-center min-w-48">
            <Shuffle className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Nivel 2
            </span>
            <span className="text-sm font-semibold text-brand-primary font-sans">
              Alterna número y letra: 1 → A → 2 → B → …
            </span>
          </Card>
        </div>

        {/* Tip */}
        <div className="flex items-start gap-2.5 bg-bg-app border border-border-line rounded-md px-4 py-3 max-w-md text-sm text-text-body font-sans">
          <Lightbulb className="w-5 h-5 shrink-0 mt-0.5 text-brand-primary" />
          <span>Toca los nodos en el orden correcto. ¡Sin errores y lo más rápido posible!</span>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar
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
          label={mode === 'basic' ? 'Nivel Básico' : 'Nivel Avanzado'}
          variant={mode === 'basic' ? 'blue' : 'green'}
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex items-center gap-2">
          {/* Errors */}
          <Badge
            label={`Fallos: ${errors}`}
            variant={errors > 0 ? 'red' : 'gray'}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold tabular-nums"
          />
          {/* Corrections */}
          <Badge
            label={`Correcciones: ${corrections}`}
            variant="gray"
            withDot={false}
            className="h-7 px-3 text-sm tabular-nums"
          />
          {/* Timer */}
          <Badge
            label={`${timeLeft}s`}
            variant={timerVariant}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold tabular-nums"
          />
        </div>
      </div>

      {/* Timer progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / currentTimeLimit) * 100}%` }}
        />
      </div>

      {/* Canvas */}
      <div
        className="relative w-full rounded-lg overflow-hidden border-2 border-border-line bg-bg-card shadow-[0px_1px_3px_0px_rgba(0,0,0,0.25)]"
        style={{ aspectRatio: '560 / 380', maxHeight: '380px' }}
      >
        {/* SVG lines */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {lines.map((line, i) => (
            <line
              key={i}
              x1={line.x1} y1={line.y1}
              x2={line.x2} y2={line.y2}
              stroke="#5d44a6"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.7"
              vectorEffect="non-scaling-stroke"
              style={{ animation: 'lineAppear 0.2s ease' }}
            />
          ))}
        </svg>

        {/* Nodes */}
        {nodes.map(node => {
          const isDone  = completedNodes.has(node.id);
          const isError = errorNodeId === node.id;
          return (
            <button
              key={node.id}
              onClick={() => handleNodeClick(node)}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              className={[
                'absolute w-11 h-11 -translate-x-1/2 -translate-y-1/2',
                'rounded-full border-2 flex items-center justify-center',
                'text-sm font-bold font-sans select-none z-10',
                'transition-all duration-150',
                isDone
                  ? 'bg-brand-primary border-brand-primary text-white cursor-default scale-100'
                  : isError
                  ? 'bg-state-error-subtle border-state-error text-state-error'
                  : 'bg-bg-card border-border-line text-text-main hover:border-brand-primary hover:scale-110 hover:shadow-md cursor-pointer',
              ].join(' ')}
            >
              {node.label}
            </button>
          );
        })}
      </div>

      {/* Completion progress bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Keyframe for line appear */}
      <style>{`
        @keyframes lineAppear {
          from { opacity: 0; }
          to   { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
};

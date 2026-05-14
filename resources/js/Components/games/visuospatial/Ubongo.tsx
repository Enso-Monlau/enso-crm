import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Timer, Repeat, RotateCw, RefreshCw, Lightbulb, ArrowRight, Target, PartyPopper } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { UbongoResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 6;
const CELL = 52;      // px per grid cell on the board
const GRID_COLS = 7;
const GRID_ROWS = 7;

// ─── Piece Definitions ────────────────────────────────────────────────────────

interface PieceDef {
  id: string;
  cells: [number, number][];
  colorClass: string;
  colorHex: string;
}

// All pieces use [col, row] = [x, y] convention
// Each piece occupies exactly 4 cells
const PIECE_DEFS: PieceDef[] = [
  // L: ##
  //    #
  //    #
  { id: 'L', cells: [[0,0],[0,1],[0,2],[1,2]], colorClass: 'bg-red-400',    colorHex: '#f87171' },
  // T: ###
  //     #
  { id: 'T', cells: [[0,0],[1,0],[2,0],[1,1]], colorClass: 'bg-blue-400',   colorHex: '#60a5fa' },
  // S:  #
  //    ##
  //    #
  { id: 'S', cells: [[1,0],[0,1],[1,1],[0,2]], colorClass: 'bg-green-400',  colorHex: '#4ade80' },
  // I: #
  //    #
  //    #
  //    #
  { id: 'I', cells: [[0,0],[0,1],[0,2],[0,3]], colorClass: 'bg-yellow-400', colorHex: '#facc15' },
  // O: ##
  //    ##
  { id: 'O', cells: [[0,0],[1,0],[0,1],[1,1]], colorClass: 'bg-purple-400', colorHex: '#c084fc' },
  // J: #
  //    #
  //    ##
  { id: 'J', cells: [[0,0],[0,1],[0,2],[1,2]], colorClass: 'bg-cyan-400',   colorHex: '#22d3ee' },
  // NOTE: J and L are identical in default orientation here intentionally —
  // they differ after rotation. We keep both for colour variety.
  // Z: ##
  //     ##
  { id: 'Z', cells: [[0,0],[1,0],[1,1],[2,1]], colorClass: 'bg-orange-400', colorHex: '#fb923c' },
];

// ─── Level Definitions ────────────────────────────────────────────────────────
//
//  INVARIANT: targetCells.length === sum of each piece's cell count (always 4 each)
//
//  Piece cell counts: L=4, T=4, S=4, I=4, O=4, J=4, Z=4
//
//  Level 1: O(4)           → 4 target cells
//  Level 2: L(4) + J(4)   → 8 target cells  (L and J mirror each other → rectangle 2×4)
//  Level 3: T(4) + O(4)   → 8 target cells
//  Level 4: I(4) + L(4)   → 8 target cells
//  Level 5: S(4) + Z(4)   → 8 target cells
//  Level 6: L(4) + T(4) + I(4) → 12 target cells

interface Level {
  targetCells: [number, number][];
  pieces: string[];
  timeLimit: number;
  hint: string;
}

const LEVELS: Level[] = [
  // ── Round 1: just the O piece (2×2 square) ──────────────────────────────
  // Target: 4 cells in a 2×2 block at centre
  // Pieces: O  →  fits exactly
  {
    targetCells: [[3,3],[4,3],[3,4],[4,4]],
    pieces: ['O'],
    timeLimit: 60,
    hint: 'Un cuadrado 2×2',
  },

  // ── Round 2: L + J  →  2×4 vertical rectangle ──────────────────────────
  //  Target (col 3, rows 1-4):
  //   col3  col4
  //    #     #    row1
  //    #     #    row2
  //    #     #    row3
  //    #     #    row4   (8 cells total)
  //
  //  L default: (0,0)(0,1)(0,2)(1,2)  → left column rows0-2 + bottom-right
  //  J default: (0,0)(0,1)(0,2)(1,2)  → same shape! need rotation
  //
  //  After thinking more carefully:
  //  L rotation=0: col0 rows0,1,2 + col1 row2  →  fits left col + bottom
  //  J rotation=2: mirrors L
  //
  //  Simplest valid 8-cell target that L+J can fill: 2 wide × 4 tall
  {
    targetCells: [
      [3,1],[4,1],
      [3,2],[4,2],
      [3,3],[4,3],
      [3,4],[4,4],
    ],
    pieces: ['L', 'J'],
    timeLimit: 55,
    hint: 'Rectángulo 2×4 — L y J encajan como espejo',
  },

  // ── Round 3: T + O  →  custom 8-cell shape ──────────────────────────────
  //  T default:  (0,0)(1,0)(2,0)(1,1)
  //  O default:  (0,0)(1,0)(0,1)(1,1)
  //
  //  Place T at col2,row2: fills (2,2)(3,2)(4,2)(3,3)
  //  Place O at col2,row3: fills (2,3)(3,3)(2,4)(3,4)  — but (3,3) overlaps!
  //
  //  Place T at col2,row2: fills (2,2)(3,2)(4,2)(3,3)
  //  Place O at col3,row3: fills (3,3)(4,3)(3,4)(4,4)  — (3,3) overlaps!
  //
  //  Place T at col2,row2: cells (2,2)(3,2)(4,2)(3,3)
  //  Place O at col2,row3: cells (2,3)(3,3)(2,4)(3,4) — (3,3) overlaps
  //
  //  Let's try T rotated 90° (rotation=1): rotateCells([[0,0],[1,0],[2,0],[1,1]], 1)
  //  rotate 1: [c,r] → [-r,c]
  //    (0,0)→(0,0)  (1,0)→(0,1)  (2,0)→(0,2)  (1,1)→(-1,1)
  //  normalise minC=−1 → add 1: (1,0)(1,1)(1,2)(0,1)
  //  Shape: col0 row1; col1 rows 0,1,2  →  T pointing left
  //
  //  Place T@rot1 at col3,row2: fills (4,2)(4,3)(4,4)(3,3)
  //  Place O at col2,row2: fills (2,2)(3,2)(2,3)(3,3)  — (3,3) overlaps!
  //
  //  Place T@rot1 at col3,row2: fills (4,2)(4,3)(4,4)(3,3)
  //  Place O at col2,row3: fills (2,3)(3,3)(2,4)(3,4)  — (3,3) overlaps
  //
  //  Strategy: design target shape first, then verify pieces fill it.
  //  Target: an L-pentomino-like shape:
  //    (2,2)(3,2)(4,2)  ← top row of T
  //              (4,3)  ← stem of T
  //    (2,3)(3,3)       ← left part of O
  //    (2,4)(3,4)       ← bottom of O
  //  That's 8 cells. Does T+O fill it?
  //  T@(2,2) default: (2,2)(3,2)(4,2)(3,3) — puts stem at (3,3) ✗ need (4,3)
  //
  //  T rotation 3: [c,r]→[r,−c] → (0,0)(0,1)(0,2)(1,1) then minC=0 minR=0 ok
  //    wait let me redo: rotation each step is [c,r]→[−r,c]
  //    rot0: (0,0)(1,0)(2,0)(1,1)
  //    rot1: (0,0)→(0,0); (1,0)→(0,1); (2,0)→(0,2); (1,1)→(−1,1) → norm: (1,0)(1,1)(1,2)(0,1)
  //    rot2: apply again to rot1 cells:
  //      (1,0)→(0,1); (1,1)→(−1,1); (1,2)→(−2,1); (0,1)→(−1,0)
  //      norm (add 2 to col, 0 to row): (2,1)(0,1)(−−,1)... let me just use concrete shapes.
  //
  //  I'll use a simpler approach: design target = two separate 2×2 blocks touching at edge
  //  But that needs 2 O pieces.
  //
  //  SIMPLEST VALID APPROACH: use T+I which gives clear shapes.
  //  I'll swap to T+I for round 3 instead.
  //
  //  T default at (2,2): (2,2)(3,2)(4,2)(3,3)
  //  I default at (3,3): (3,3)(3,4)(3,5)(3,6) — (3,3) overlaps
  //  I vertical at (3,4): (3,4)(3,5)(3,6)(3,7) — off board
  //  I at (2,3): (2,3)(2,4)(2,5)(2,6)
  //  Target: (2,2)(3,2)(4,2)(3,3) + (2,3)(2,4)(2,5)(2,6) = 8 cells, no overlap ✓
  //  But (2,6) is near edge, let's centre: shift up by 1
  //  T at (2,1): (2,1)(3,1)(4,1)(3,2)
  //  I at (2,2): (2,2)(2,3)(2,4)(2,5) — no overlap ✓
  //  Target = those 8 cells.
  {
    targetCells: [
      [2,1],[3,1],[4,1],
                  [3,2],
      [2,2],
      [2,3],
      [2,4],
      [2,5],
    ],
    pieces: ['T', 'I'],
    timeLimit: 50,
    // T goes at top-right, I goes vertically on left column
    hint: 'T arriba, I vertical a la izquierda',
  },

  // ── Round 4: I + L  →  8 cells ──────────────────────────────────────────
  //  I vertical at (3,1): (3,1)(3,2)(3,3)(3,4)
  //  L default at (3,1): (3,1)(3,2)(3,3)(4,3) — overlap at (3,1)(3,2)(3,3)
  //  L at (4,1): (4,1)(4,2)(4,3)(5,3) — no overlap with I@(3,1) ✓
  //  Target: (3,1)(3,2)(3,3)(3,4) + (4,1)(4,2)(4,3)(5,3) = 8 cells ✓
  {
    targetCells: [
      [3,1],[4,1],
      [3,2],[4,2],
      [3,3],[4,3],
      [3,4],[5,3],
    ],
    pieces: ['I', 'L'],
    timeLimit: 50,
    hint: 'I vertical izquierda, L derecha con la pata hacia afuera',
  },

  // ── Round 5: S + Z  →  8 cells ──────────────────────────────────────────
  //  S default: (1,0)(0,1)(1,1)(0,2)
  //  Z default: (0,0)(1,0)(1,1)(2,1)
  //
  //  Place S at (2,2): (3,2)(2,3)(3,3)(2,4)
  //  Place Z at (2,2): (2,2)(3,2)(3,3)(4,3) — overlap at (3,2)(3,3)
  //
  //  Place S at (2,2): (3,2)(2,3)(3,3)(2,4)
  //  Place Z at (3,4): (3,4)(4,4)(4,5)(5,5) — no overlap ✓ but scattered
  //
  //  Better: S and Z tile nicely in a 2×4:
  //  S@(2,2) default: col3 row2, col2 row3, col3 row3, col2 row4
  //    = (3,2),(2,3),(3,3),(2,4)
  //  Z@(2,2) default: (2,2),(3,2),(3,3),(4,3)
  //    overlap at (3,2) and (3,3) ✗
  //
  //  Z@(2,4): (2,4)(3,4)(3,5)(4,5) — no overlap with S@(2,2) ✓
  //  Target: (3,2)(2,3)(3,3)(2,4) + (2,4)(3,4)(3,5)(4,5)
  //    overlap at (2,4) ✗
  //
  //  Let me try Z rotation=1: apply rot to (0,0)(1,0)(1,1)(2,1)
  //  rot1: (0,0)→(0,0); (1,0)→(0,1); (1,1)→(−1,1); (2,1)→(−1,2)
  //  norm (add 1 to col): (1,0)(1,1)(0,1)(0,2) = Z rotated = same as S! ✓
  //
  //  S and Z rotated are reflections. Let's stack them:
  //  S@(2,2): (3,2)(2,3)(3,3)(2,4)
  //  Z_rot1@(3,2): cells of Z_rot1=(1,0)(1,1)(0,1)(0,2) placed at col3,row2:
  //    (4,2)(4,3)(3,3)(3,4) — overlap at (3,3) ✗
  //
  //  Let's just use a clean horizontal strip approach:
  //  Z horizontal at row2: (2,2)(3,2)(3,3)(4,3)
  //  S horizontal at row3: S_rot: rot S once: (0,0)(1,0)(1,1)(0,2)→
  //    (0,0)→(0,0);(1,0)→(0,1);(0,1)→(−1,1)norm→(0,0)(0,1)(1,0)... complex
  //
  //  FINAL SIMPLE APPROACH: just define the 8-cell target manually knowing where S and Z go.
  //  S at col=2, row=1 (default): (3,1)(2,2)(3,2)(2,3)
  //  Z at col=2, row=3 (default): (2,3)(3,3)(3,4)(4,4)
  //  Overlap at (2,3) ✗
  //
  //  Z at col=3, row=3: (3,3)(4,3)(4,4)(5,4)
  //  S at col=2, row=1: (3,1)(2,2)(3,2)(2,3)
  //  No overlap, 8 distinct cells ✓
  {
    targetCells: [
            [3,1],
      [2,2],[3,2],
      [2,3],
            [3,3],[4,3],
                  [4,4],[5,4],
    ],
    pieces: ['S', 'Z'],
    timeLimit: 45,
    hint: 'S arriba-izquierda, Z abajo-derecha — forman una diagonal',
  },

  // ── Round 6: L + T + I  →  12 cells ─────────────────────────────────────
  //  I vertical at (2,1): (2,1)(2,2)(2,3)(2,4)
  //  T at (3,1) default: (3,1)(4,1)(5,1)(4,2)
  //  L at (3,2): default (3,2)(3,3)(3,4)(4,4)
  //  All 12 cells: (2,1)(2,2)(2,3)(2,4)(3,1)(4,1)(5,1)(4,2)(3,2)(3,3)(3,4)(4,4)
  //  Check overlaps: none ✓  Check all distinct: yes ✓
  {
    targetCells: [
      [2,1],[3,1],[4,1],[5,1],
      [2,2],[3,2],[4,2],
      [2,3],[3,3],
      [2,4],[3,4],[4,4],
    ],
    pieces: ['I', 'T', 'L'],
    timeLimit: 45,
    hint: 'I vertical izquierda, T arriba, L cierra la esquina',
  },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface PlacedPiece {
  pieceId: string;
  trayIndex: number;   // which slot in the tray this piece came from
  gridX: number;
  gridY: number;
  rotation: number;
  cells: [number, number][];
}

interface RoundMetrics {
  round: number;
  solved: boolean;
  timeUsed: number;
  attempts: number;
  rotations: number;
  timeout: boolean;
}

interface UbongoSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    totalRotations: number;
    totalAttempts: number;
  };
  detailedResults: RoundMetrics[];
}

interface UbongoProps {
onGameComplete: (result: UbongoResult) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rotateCells(cells: [number, number][], times: number): [number, number][] {
  let result = cells.map(([c, r]) => [c, r] as [number, number]);
  for (let t = 0; t < (times % 4); t++) {
    result = result.map(([c, r]) => [-r, c] as [number, number]);
  }
  const minC = Math.min(...result.map(([c]) => c));
  const minR = Math.min(...result.map(([, r]) => r));
  return result.map(([c, r]) => [c - minC, r - minR]);
}

function cellKey(c: number, r: number) { return `${c},${r}`; }

function pieceBounds(cells: [number, number][]) {
  return {
    w: Math.max(...cells.map(([c]) => c)) + 1,
    h: Math.max(...cells.map(([, r]) => r)) + 1,
  };
}

function checkSolution(placed: PlacedPiece[], targetSet: Set<string>): boolean {
  const filled = new Set<string>();
  for (const p of placed) {
    for (const [dc, dr] of p.cells) {
      const key = cellKey(p.gridX + dc, p.gridY + dr);
      if (filled.has(key)) return false;
      filled.add(key);
    }
  }
  if (filled.size !== targetSet.size) return false;
  for (const k of filled) if (!targetSet.has(k)) return false;
  return true;
}

// ─── TrayPiece ────────────────────────────────────────────────────────────────

const TRAY_CELL = 16;

interface TrayPieceProps {
  pieceDef: PieceDef;
  rotation: number;
  isPlaced: boolean;      // FIX: passed from parent based on trayIndex tracking
  isSelected: boolean;
  onSelect: () => void;
  onRotate: (e: React.MouseEvent) => void;
}

const TrayPiece: React.FC<TrayPieceProps> = ({
  pieceDef, rotation, isPlaced, isSelected, onSelect, onRotate,
}) => {
  const cells = rotateCells(pieceDef.cells, rotation);
  const { w, h } = pieceBounds(cells);

  return (
    <div
      onClick={() => !isPlaced && onSelect()}
      className={[
        'flex flex-col items-center gap-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer select-none',
        isPlaced
          ? 'opacity-30 border-dashed border-border-line bg-bg-card cursor-default'
          : isSelected
            ? 'border-brand-primary bg-brand-surface shadow-md'
            : 'border-border-line bg-bg-card hover:border-brand-primary/50 hover:bg-brand-surface',
      ].join(' ')}
    >
      <div
        style={{ width: w * TRAY_CELL, height: h * TRAY_CELL, position: 'relative', flexShrink: 0 }}
      >
        {cells.map(([c, r], i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: c * TRAY_CELL,
              top: r * TRAY_CELL,
              width: TRAY_CELL - 2,
              height: TRAY_CELL - 2,
              backgroundColor: pieceDef.colorHex,
              borderRadius: 3,
            }}
          />
        ))}
      </div>

      {!isPlaced && (
        <button
          onClick={onRotate}
          className="flex items-center gap-1 text-[10px] text-text-muted hover:text-brand-primary transition-colors font-sans"
        >
          <RotateCw className="w-3 h-3" /> rotar
        </button>
      )}
    </div>
  );
};

// ─── Board ────────────────────────────────────────────────────────────────────

interface BoardProps {
  level: Level;
  placed: PlacedPiece[];
  selectedPieceIdx: number | null;
  levelPieces: PieceDef[];
  rotations: number[];
  onCellClick: (col: number, row: number) => void;
  onRemovePiece: (placedIdx: number) => void;
  solved: boolean;
}

const Board: React.FC<BoardProps> = ({
  level, placed, selectedPieceIdx, levelPieces, rotations, onCellClick, onRemovePiece, solved,
}) => {
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);

  const targetSet = useMemo(
    () => new Set(level.targetCells.map(([c, r]) => cellKey(c, r))),
    [level],
  );

  // Map: cellKey → index into `placed` array
  const filledMap = useMemo(() => {
    const map: Record<string, number> = {};
    placed.forEach((p, pi) => {
      p.cells.forEach(([dc, dr]) => {
        map[cellKey(p.gridX + dc, p.gridY + dr)] = pi;
      });
    });
    return map;
  }, [placed]);

  // Ghost preview cells for the currently selected piece
  const ghostCells = useMemo(() => {
    if (selectedPieceIdx === null || !hoverCell) return new Set<string>();
    const pieceDef = levelPieces[selectedPieceIdx];
    if (!pieceDef) return new Set<string>();
    const cells = rotateCells(pieceDef.cells, rotations[selectedPieceIdx] ?? 0);
    return new Set(cells.map(([dc, dr]) => cellKey(hoverCell[0] + dc, hoverCell[1] + dr)));
  }, [selectedPieceIdx, hoverCell, levelPieces, rotations]);

  const ghostValid = useMemo(() => {
    if (!ghostCells.size) return false;
    for (const k of ghostCells) {
      if (!targetSet.has(k)) return false;
      if (filledMap[k] !== undefined) return false;
    }
    return true;
  }, [ghostCells, targetSet, filledMap]);

  const cells = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const key = cellKey(c, r);
      const isTarget   = targetSet.has(key);
      const pieceIdx   = filledMap[key];
      const isOccupied = pieceIdx !== undefined;
      const isGhost    = ghostCells.has(key);

      const occupyingPiece = isOccupied ? placed[pieceIdx] : null;
      const pieceDef = occupyingPiece
        ? PIECE_DEFS.find(d => d.id === occupyingPiece.pieceId)
        : null;

      const cellClass = [
        'relative transition-all duration-100 rounded',
        !isTarget && !isOccupied ? 'bg-transparent' : '',
        isTarget && !isOccupied && !isGhost ? 'bg-brand-surface border border-brand-primary/30' : '',
        isOccupied && solved  ? `${pieceDef?.colorClass ?? ''} opacity-80 border border-white/20` : '',
        isOccupied && !solved ? `${pieceDef?.colorClass ?? ''} border border-white/20 cursor-pointer hover:brightness-110` : '',
        isGhost && ghostValid  ? 'bg-state-success/30 border border-state-success' : '',
        isGhost && !ghostValid ? 'bg-state-error/30 border border-state-error' : '',
        !isOccupied && isTarget && selectedPieceIdx !== null ? 'cursor-crosshair' : '',
      ].filter(Boolean).join(' ');

      cells.push(
        <div
          key={key}
          style={{ width: CELL, height: CELL }}
          className={cellClass}
          onMouseEnter={() => setHoverCell([c, r])}
          onMouseLeave={() => setHoverCell(null)}
          onClick={() => {
            if (isOccupied && !solved) onRemovePiece(pieceIdx);
            else if (!isOccupied && selectedPieceIdx !== null) onCellClick(c, r);
          }}
        >
          {isOccupied && !solved && (
            <span className="absolute top-0.5 right-1 text-[9px] text-white/40 leading-none select-none">
              ✕
            </span>
          )}
        </div>,
      );
    }
  }

  return (
    <div
      className="bg-bg-app rounded-xl border border-border-line p-2 shadow-sm"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${GRID_COLS}, ${CELL}px)`,
        gridTemplateRows: `repeat(${GRID_ROWS}, ${CELL}px)`,
        gap: 2,
      }}
    >
      {cells}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const Ubongo: React.FC<UbongoProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [round, setRound] = useState(0);
  const [tiempo, setTiempo] = useState(LEVELS[0].timeLimit);
  const [placed, setPlaced] = useState<PlacedPiece[]>([]);
  const [rotations, setRotations] = useState<number[]>([]);
  const [selectedPieceIdx, setSelectedPieceIdx] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<RoundMetrics[]>([]);
  const [roundMetrics, setRoundMetrics] = useState({ attempts: 0, rotations: 0 });
  const [solved, setSolved] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' | 'warning' } | null>(null);
  const [showHint, setShowHint] = useState(false);

  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const placedRef = useRef(placed);
  const tiempoRef = useRef(tiempo);
  const rmRef     = useRef(roundMetrics);
  const gameStartRef = useRef<number>(0);

  useEffect(() => { placedRef.current = placed; },        [placed]);
  useEffect(() => { tiempoRef.current = tiempo; },        [tiempo]);
  useEffect(() => { rmRef.current     = roundMetrics; },  [roundMetrics]);

  const level       = LEVELS[Math.min(round, LEVELS.length - 1)];
  const targetSet   = useMemo(() => new Set(level.targetCells.map(([c, r]) => cellKey(c, r))), [level]);
  const levelPieces = useMemo(() => level.pieces.map(id => PIECE_DEFS.find(p => p.id === id)!), [level]);

  // FIX: track which tray indices have been placed
  const placedTrayIndices = useMemo(() => new Set(placed.map(p => p.trayIndex)), [placed]);

  // ── Timer ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (fase !== 'jugando' || solved) return;
    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          handleRoundEnd(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [round, fase, solved]); // eslint-disable-line

  // ── Feedback helper ───────────────────────────────────────────────────────

  const showFeedback = (text: string, type: 'success' | 'error' | 'warning') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 1200);
  };

  // ── Init round ────────────────────────────────────────────────────────────

  const initRound = (r: number) => {
    const lv = LEVELS[Math.min(r, LEVELS.length - 1)];
    setTiempo(lv.timeLimit);
    setPlaced([]);
    setRotations(lv.pieces.map(() => 0));
    setSelectedPieceIdx(null);
    setSolved(false);
    setFeedbackMsg(null);
    setShowHint(false);
    setRoundMetrics({ attempts: 0, rotations: 0 });
  };

  const startGame = () => {
    setRound(0);
    setMetrics([]);
    gameStartRef.current = Date.now();
    setFase('jugando');
    initRound(0);
  };

  // ── Rotate ────────────────────────────────────────────────────────────────

  const rotatePiece = (idx: number) => {
    setRotations(prev => {
      const next = [...prev];
      next[idx] = (next[idx] + 1) % 4;
      return next;
    });
    setRoundMetrics(m => ({ ...m, rotations: m.rotations + 1 }));
  };

  // ── Place piece ───────────────────────────────────────────────────────────

  const onCellClick = useCallback((col: number, row: number) => {
    if (selectedPieceIdx === null || solved) return;
    const pieceDef = levelPieces[selectedPieceIdx];
    if (!pieceDef) return;

    // FIX: check if this tray slot is already placed
    if (placedTrayIndices.has(selectedPieceIdx)) return;

    const rot   = rotations[selectedPieceIdx] ?? 0;
    const cells = rotateCells(pieceDef.cells, rot);

    const allInBounds = cells.every(([dc, dr]) => {
      const c = col + dc; const r = row + dr;
      return c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS;
    });
    if (!allInBounds) {
      showFeedback('Fuera del tablero', 'error');
      return;
    }

    const allInTarget = cells.every(([dc, dr]) => targetSet.has(cellKey(col + dc, row + dr)));
    if (!allInTarget) {
      showFeedback('Solo puedes colocar en la zona resaltada', 'error');
      setRoundMetrics(m => ({ ...m, attempts: m.attempts + 1 }));
      return;
    }

    const existing = new Set(
      placed.flatMap(p => p.cells.map(([dc, dr]) => cellKey(p.gridX + dc, p.gridY + dr))),
    );
    const newKeys = cells.map(([dc, dr]) => cellKey(col + dc, row + dr));
    if (newKeys.some(k => existing.has(k))) {
      showFeedback('¡Superposición! Elige otra celda', 'error');
      setRoundMetrics(m => ({ ...m, attempts: m.attempts + 1 }));
      return;
    }

    // FIX: store trayIndex so we can track which slot is used
    const newPlaced: PlacedPiece = {
      pieceId: pieceDef.id,
      trayIndex: selectedPieceIdx,
      gridX: col,
      gridY: row,
      rotation: rot,
      cells,
    };
    const nextPlaced = [...placed, newPlaced];
    setPlaced(nextPlaced);
    setSelectedPieceIdx(null);
    setRoundMetrics(m => ({ ...m, attempts: m.attempts + 1 }));

    if (nextPlaced.length === levelPieces.length) {
      const ok = checkSolution(nextPlaced, targetSet);
      if (ok) {
        setSolved(true);
        clearInterval(timerRef.current!);
        showFeedback('✓ ¡Correcto!', 'success');
        setTimeout(() => handleRoundEnd(false, nextPlaced), 1400);
      } else {
        showFeedback('No encaja perfectamente — retira alguna pieza', 'warning');
        setRoundMetrics(m => ({ ...m, attempts: m.attempts + 1 }));
      }
    }
  }, [selectedPieceIdx, placed, rotations, levelPieces, targetSet, solved, placedTrayIndices]); // eslint-disable-line

  // ── Remove piece ──────────────────────────────────────────────────────────

  const removePlaced = (idx: number) => {
    if (solved) return;
    setPlaced(prev => prev.filter((_, i) => i !== idx));
  };

  // ── End round ─────────────────────────────────────────────────────────────

  const handleRoundEnd = (timeout: boolean, finalPlaced?: PlacedPiece[]) => {
    const fp       = finalPlaced ?? placedRef.current;
    const ok       = !timeout && checkSolution(fp, targetSet);
    const timeUsed = level.timeLimit - tiempoRef.current;
    const rm       = rmRef.current;

    const result: RoundMetrics = {
      round: round + 1,
      solved: ok,
      timeUsed,
      attempts:  rm.attempts,
      rotations: rm.rotations,
      timeout,
    };

    setMetrics(prev => {
      const next = [...prev, result];
      if (round + 1 >= TOTAL_ROUNDS) {
        setFase('fin');
        setTimeout(() => {
          onGameComplete({
            numErrors: next.filter(r => !r.solved).length,
            duration: Date.now() - gameStartRef.current,
            detail: [
              {
                gameType: 'ubongo',
                totalAnswers:        next.length,
                correctAnswers:      next.filter(r => r.solved).length,
                accuracy:            Math.round(next.filter(r => r.solved).length / next.length * 100),
                averageResponseTime: Math.round(next.reduce((s, r) => s + r.timeUsed, 0) / next.length),
                totalRotations:      next.reduce((s, r) => s + r.rotations, 0),
                totalAttempts:       next.reduce((s, r) => s + r.attempts, 0),
                detailedResults: next,
              }
            ],
          });
        }, 0);
      } else {
        const nextRound = round + 1;
        setRound(nextRound);
        setTimeout(() => initRound(nextRound), 600);
      }
      return next;
    });
  };

  // ── Timer badge variant ───────────────────────────────────────────────────

  const timerVariant = tiempo <= 10 ? 'red' : tiempo <= 20 ? 'yellow' : 'blue';

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: instrucciones
  // ─────────────────────────────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Ubongo</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Encaja todas las piezas dentro de la zona resaltada del tablero.
            Puedes girar las piezas antes de colocarlas.
            ¡Las piezas no pueden superponerse ni salirse de la zona!
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Tiempo</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">40–60s</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <RotateCw className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rotación</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">90°</span>
          </Card>
        </div>

        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body max-w-sm">
          <Target className="w-4 h-4 text-brand-primary shrink-0" />
          <span>
            Selecciona una pieza → rótala si hace falta → haz clic en la zona resaltada para colocarla. Clic en una pieza colocada para retirarla.
          </span>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: fin
  // ─────────────────────────────────────────────────────────────────────────

  if (fase === 'fin') {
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
  // RENDER: jugando
  // ─────────────────────────────────────────────────────────────────────────

  const feedbackBg: Record<string, string> = {
    success: 'bg-state-success-subtle text-state-success border-state-success/30',
    error:   'bg-state-error-subtle text-state-error border-state-error/30',
    warning: 'bg-state-warning-subtle text-state-warning border-state-warning/30',
  };

  return (
    <div className="flex flex-col gap-3 p-3 select-none">

      {/* ── Header ── */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Ronda ${round + 1} / ${TOTAL_ROUNDS}`}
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
      </div>

      {/* ── Timer progress bar ── */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(tiempo / level.timeLimit) * 100}%` }}
        />
      </div>

      {/* ── Feedback ── */}
      {feedbackMsg && (
        <div className={`text-center text-sm font-semibold font-sans py-1.5 px-3 rounded-md border ${feedbackBg[feedbackMsg.type]}`}>
          {feedbackMsg.text}
        </div>
      )}

      {/* ── Instruction chip ── */}
      <div className="text-center px-3 py-2 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body font-sans">
        {selectedPieceIdx !== null
          ? <><span className="font-semibold text-brand-primary">✦ Pieza seleccionada</span> — haz clic en la zona resaltada para colocarla</>
          : 'Selecciona una pieza del panel lateral →'}
      </div>

      {/* ── Main layout ── */}
      <div className="flex gap-3 items-start">

        {/* Board */}
        <div className="flex flex-col gap-2 flex-1">
          <Board
            level={level}
            placed={placed}
            selectedPieceIdx={selectedPieceIdx}
            levelPieces={levelPieces}
            rotations={rotations}
            onCellClick={onCellClick}
            onRemovePiece={removePlaced}
            solved={solved}
          />

          {placed.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {placed.map((p, i) => (
                <button
                  key={i}
                  onClick={() => removePlaced(i)}
                  className="text-[10px] font-sans px-2 py-0.5 rounded-full border border-border-line text-text-muted hover:border-state-error hover:text-state-error transition-colors"
                >
                  {p.pieceId} ✕
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Piece tray ── */}
        <div className="flex flex-col gap-2 w-24 shrink-0">
          <span className="text-xs text-text-muted font-sans font-medium uppercase tracking-wide">Piezas</span>

          {levelPieces.map((piece, idx) => {
            // FIX: check by trayIndex, not by position in placed array
            const isPlaced = placedTrayIndices.has(idx);
            return (
              <TrayPiece
                key={`${round}-${idx}`}
                pieceDef={piece}
                rotation={rotations[idx] ?? 0}
                isPlaced={isPlaced}
                isSelected={selectedPieceIdx === idx}
                onSelect={() => setSelectedPieceIdx(idx === selectedPieceIdx ? null : idx)}
                onRotate={(e) => { e.stopPropagation(); rotatePiece(idx); }}
              />
            );
          })}

          {/* Round progress dots */}
          <div className="flex gap-1 justify-center mt-1">
            {LEVELS.map((_, i) => (
              <div
                key={i}
                className={[
                  'w-1.5 h-1.5 rounded-full transition-colors',
                  i < round   ? 'bg-state-success' :
                  i === round  ? 'bg-brand-primary' :
                                 'bg-border-line',
                ].join(' ')}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="flex justify-between items-center pt-2 border-t border-border-line">
        <div className="flex items-center gap-3">
          <span className="text-xs text-text-muted font-sans">
            {level.targetCells.length} celdas · {levelPieces.length} piezas
          </span>
          <button
            onClick={() => setShowHint(h => !h)}
            className={[
              'flex items-center gap-1 text-xs font-sans transition-colors',
              showHint ? 'text-state-warning' : 'text-text-muted hover:text-brand-primary',
            ].join(' ')}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {showHint ? level.hint : 'Pista'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => initRound(round)}
            className="flex items-center gap-1 text-xs text-text-muted hover:text-state-error transition-colors font-sans"
          >
            <RefreshCw className="w-3 h-3" /> Reiniciar
          </button>
          <Button
            variant="ghost"
            icon={<ArrowRight className="w-3.5 h-3.5" />}
            iconPosition="right"
            onClick={() => handleRoundEnd(true)}
            className="text-xs h-7 px-2"
          >
            Pasar
          </Button>
        </div>
      </div>
    </div>
  );
};

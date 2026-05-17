import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import {
  Shuffle,
  Brain,
  Target,
  Repeat,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Lightbulb,
  BarChart2,
  PartyPopper,
  Palette,
  Shapes,
  Hash,
} from 'lucide-react';
import { HiddenRuleResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_TRIALS       = 24;   // Total de intentos
const RULE_CHANGE_AFTER  = 6;    // Cambios cada N intentos correctos consecutivos
const MIN_TRIALS_BEFORE_CHANGE = 4; // Mínimo intentos con regla correcta antes de cambiar

// ─── Types ────────────────────────────────────────────────────────────────────

type Rule = 'color' | 'shape' | 'count';

interface Card_ {
  color: 'rojo' | 'azul' | 'verde' | 'amarillo';
  shape: 'círculo' | 'cuadrado' | 'triángulo' | 'estrella';
  count: 1 | 2 | 3 | 4;
}

type Pile = 'A' | 'B' | 'C' | 'D';

interface Trial {
  card: Card_;
  rule: Rule;
  correctPile: Pile;
  chosenPile: Pile | null;
  correct: boolean | null;
  responseTimeMs: number;
  perseverativeError: boolean; // usó la regla anterior incorrectamente
}

interface RulePhase {
  rule: Rule;
  startTrial: number;
  trialsToLearn: number; // cuántos intentos tardó en aprender la regla
}

interface GameSummary {
  gameType: string;
  summary: {
    totalTrials: number;
    correctTrials: number;
    accuracy: number;
    averageResponseTime: number;
    perseverativeErrors: number;
    ruleChanges: number;
    rulePhases: RulePhase[];
  };
  detailedResults: Trial[];
}

interface HiddenRuleProps {
onGameComplete: (result: HiddenRuleResult) => void;
}

// ─── Card visuals ─────────────────────────────────────────────────────────────

const COLOR_STYLES: Record<Card_['color'], { bg: string; text: string; border: string }> = {
  rojo:     { bg: 'bg-red-100',    text: 'text-red-600',    border: 'border-red-300' },
  azul:     { bg: 'bg-blue-100',   text: 'text-blue-600',   border: 'border-blue-300' },
  verde:    { bg: 'bg-green-100',  text: 'text-green-600',  border: 'border-green-300' },
  amarillo: { bg: 'bg-yellow-100', text: 'text-yellow-600', border: 'border-yellow-300' },
};

const COLOR_BG_SOLID: Record<Card_['color'], string> = {
  rojo:     'bg-red-500',
  azul:     'bg-blue-500',
  verde:    'bg-green-500',
  amarillo: 'bg-yellow-400',
};

// SVG shapes
const ShapeSVG: React.FC<{ shape: Card_['shape']; color: string; size?: number }> = ({ shape, color, size = 32 }) => {
  const fill = color;
  switch (shape) {
    case 'círculo':
      return <circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={fill} />;
    case 'cuadrado':
      return <rect x={2} y={2} width={size - 4} height={size - 4} fill={fill} />;
    case 'triángulo':
      return <polygon points={`${size / 2},2 ${size - 2},${size - 2} 2,${size - 2}`} fill={fill} />;
    case 'estrella': {
      const cx = size / 2, cy = size / 2, r1 = size / 2 - 2, r2 = r1 * 0.45;
      const pts = Array.from({ length: 10 }, (_, i) => {
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? r1 : r2;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      }).join(' ');
      return <polygon points={pts} fill={fill} />;
    }
  }
};

// SVG fill colors for shapes
const SVG_COLORS: Record<Card_['color'], string> = {
  rojo: '#ef4444', azul: '#3b82f6', verde: '#22c55e', amarillo: '#eab308',
};

// ─── Card renderer ────────────────────────────────────────────────────────────

const GameCard: React.FC<{ card: Card_; size?: 'sm' | 'lg' }> = ({ card, size = 'lg' }) => {
  const dim    = size === 'lg' ? 28 : 18;
  const gap    = size === 'lg' ? 'gap-1.5' : 'gap-1';
  const wrap   = size === 'lg' ? 'w-36 h-44' : 'w-20 h-24';
  const border = COLOR_STYLES[card.color].border;

  return (
    <div
      className={`
        ${wrap} rounded-xl border-2 ${border} bg-bg-card
        flex flex-col items-center justify-center ${gap}
        shadow-sm select-none
      `}
    >
      {Array.from({ length: card.count }).map((_, i) => (
        <svg key={i} width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`}>
          <ShapeSVG shape={card.shape} color={SVG_COLORS[card.color]} size={dim} />
        </svg>
      ))}
    </div>
  );
};

// ─── Pile reference card (top of each pile) ───────────────────────────────────

const PILE_LABELS: Record<Pile, string> = { A: 'A', B: 'B', C: 'C', D: 'D' };

const REFERENCE_CARDS: Record<Pile, Card_> = {
  A: { color: 'rojo',     shape: 'círculo',    count: 1 },
  B: { color: 'azul',     shape: 'cuadrado',   count: 2 },
  C: { color: 'verde',    shape: 'triángulo',  count: 3 },
  D: { color: 'amarillo', shape: 'estrella',   count: 4 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const COLORS:  Card_['color'][] = ['rojo', 'azul', 'verde', 'amarillo'];
const SHAPES:  Card_['shape'][] = ['círculo', 'cuadrado', 'triángulo', 'estrella'];
const COUNTS:  Card_['count'][] = [1, 2, 3, 4];
const PILES:   Pile[]           = ['A', 'B', 'C', 'D'];
const RULES:   Rule[]           = ['color', 'shape', 'count'];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateCard(): Card_ {
  return {
    color: randomFrom(COLORS),
    shape: randomFrom(SHAPES),
    count: randomFrom(COUNTS),
  };
}

/** Given the current rule, which pile matches this card? */
function correctPileForRule(card: Card_, rule: Rule): Pile {
  switch (rule) {
    case 'color': {
      const idx = COLORS.indexOf(card.color);
      return PILES[idx];
    }
    case 'shape': {
      const idx = SHAPES.indexOf(card.shape);
      return PILES[idx];
    }
    case 'count': {
      const idx = COUNTS.indexOf(card.count);
      return PILES[idx];
    }
  }
}

// ─── Main component ───────────────────────────────────────────────────────────

export const HiddenRule: React.FC<HiddenRuleProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'feedback' | 'fin'>('instrucciones');

  // Game state
  const [trialIndex,     setTrialIndex]     = useState(0);
  const [currentCard,    setCurrentCard]    = useState<Card_>(generateCard());
  const [currentRule,    setCurrentRule]    = useState<Rule>(() => randomFrom(RULES));
  const [trials,         setTrials]         = useState<Trial[]>([]);
  const [consecutiveHits, setConsecutiveHits] = useState(0);
  const [rulePhases,     setRulePhases]     = useState<RulePhase[]>([]);
  const [phaseStart,     setPhaseStart]     = useState(0);

  // Feedback state
  const [lastFeedback,   setLastFeedback]   = useState<'correct' | 'incorrect' | null>(null);
  const [perseverative,  setPerseverative]  = useState(false);

  // Timing
  const trialStartRef = useRef<number>(Date.now());
  const gameStartRef  = useRef<number>(0);

  // Previous rule (for perseverative error detection)
  const prevRuleRef   = useRef<Rule | null>(null);

  const startGame = () => {
    const firstRule = randomFrom(RULES);
    setCurrentRule(firstRule);
    setCurrentCard(generateCard());
    setTrials([]);
    setTrialIndex(0);
    setConsecutiveHits(0);
    setRulePhases([]);
    setPhaseStart(0);
    prevRuleRef.current = null;
    gameStartRef.current = Date.now();
    trialStartRef.current = Date.now();
    setFase('jugando');
  };

  const handlePileClick = useCallback((pile: Pile) => {
    if (fase !== 'jugando') return;

    const elapsed    = Date.now() - trialStartRef.current;
    const correct_p  = correctPileForRule(currentCard, currentRule);
    const isCorrect  = pile === correct_p;

    // Perseverative error: the previous rule would have given a correct answer
    // but current is wrong (and there IS a previous rule)
    let isPerseverative = false;
    if (!isCorrect && prevRuleRef.current) {
      const prevCorrect = correctPileForRule(currentCard, prevRuleRef.current);
      isPerseverative = pile === prevCorrect;
    }

    const trial: Trial = {
      card:            currentCard,
      rule:            currentRule,
      correctPile:     correct_p,
      chosenPile:      pile,
      correct:         isCorrect,
      responseTimeMs:  elapsed,
      perseverativeError: isPerseverative,
    };

    const newTrials     = [...trials, trial];
    const newConsec     = isCorrect ? consecutiveHits + 1 : 0;
    let   newRule       = currentRule;
    let   newRulePhases = rulePhases;
    let   newPhaseStart = phaseStart;

    // Check if rule should change
    if (newConsec >= RULE_CHANGE_AFTER && trialIndex + 1 >= phaseStart + MIN_TRIALS_BEFORE_CHANGE) {
      // Record phase
      newRulePhases = [
        ...rulePhases,
        {
          rule:         currentRule,
          startTrial:   phaseStart,
          trialsToLearn: trialIndex - phaseStart + 1,
        },
      ];
      // Pick a different rule
      const remaining = RULES.filter(r => r !== currentRule);
      newRule         = randomFrom(remaining);
      prevRuleRef.current = currentRule;
      newPhaseStart   = trialIndex + 1;
      setConsecutiveHits(0);
      setRulePhases(newRulePhases);
      setCurrentRule(newRule);
      setPhaseStart(newPhaseStart);
    } else {
      setConsecutiveHits(newConsec);
    }

    setTrials(newTrials);
    setLastFeedback(isCorrect ? 'correct' : 'incorrect');
    setPerseverative(isPerseverative);
    setFase('feedback');

    // After feedback pause, advance
    setTimeout(() => {
      const nextIdx = trialIndex + 1;
      if (nextIdx >= TOTAL_TRIALS) {
        // Finish
        const totalCorrect = newTrials.filter(t => t.correct).length;
        const persCount    = newTrials.filter(t => t.perseverativeError).length;
        const avgTime      = Math.round(
          newTrials.reduce((s, t) => s + t.responseTimeMs, 0) / newTrials.length
        );

        setFase('fin');
        setTimeout(() => {
          onGameComplete({
            numErrors: newTrials.length - totalCorrect,
            duration: Date.now() - gameStartRef.current,
            detail: [
              {
                gameType:       'hiddenrule',
                totalTrials:    newTrials.length,
                totalAnswers:   newTrials.length,
                correctTrials:  totalCorrect,
                correctAnswers: totalCorrect,
                accuracy:            Math.round((totalCorrect / newTrials.length) * 100),
                averageResponseTime: avgTime,
                perseverativeErrors: persCount,
                ruleChanges:         newRulePhases.length,
                rulePhases:          newRulePhases.map((p, i) => ({
                  rule:       String(p.rule),
                  startTrial: p.startTrial,
                  endTrial:   i + 1 < newRulePhases.length
                    ? newRulePhases[i + 1].startTrial - 1
                    : newTrials.length,
                })),
                detailedResults: newTrials.map((t, i) => ({
                  trialNumber:  i + 1,
                  stimulus:     t.card,
                  response:     t.chosenPile ?? 'none',
                  correct:      t.correct ?? false,
                  responseTime: t.responseTimeMs,
                  errorType:    t.perseverativeError ? 'perseverative' : undefined,
                })),
              }
            ],
          });
        }, 0);
      } else {
        setTrialIndex(nextIdx);
        setCurrentCard(generateCard());
        trialStartRef.current = Date.now();
        setFase('jugando');
      }
    }, 900);
  }, [fase, currentCard, currentRule, consecutiveHits, trials, trialIndex, rulePhases, phaseStart, onGameComplete]);

  // ── Stats for the HUD ───────────────────────────────────────────────────────
  const correctSoFar = trials.filter(t => t.correct).length;
  const accuracy     = trials.length > 0 ? Math.round((correctSoFar / trials.length) * 100) : 0;
  const progress     = Math.round((trialIndex / TOTAL_TRIALS) * 100);

  // ── RENDER: Instrucciones ───────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Clasificación por Regla Oculta</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Verás una carta con un color, una forma y un número de figuras.
            Colócala en el montón correcto (A, B, C o D).
            El juego te dirá si acertaste o fallaste, pero <strong className="text-text-main">nunca te dirá la regla</strong>.
            ¡Descúbrela tú solo!
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Intentos</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_TRIALS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Shuffle className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Reglas posibles</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">3</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Brain className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">La regla cambia</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">sin aviso</span>
          </Card>
        </div>

        {/* Pistas de reglas */}
        <div className="flex gap-2 flex-wrap justify-center">
          {[
            { icon: <Palette className="w-4 h-4" />, label: 'Color', desc: 'rojo=A · azul=B · verde=C · amarillo=D' },
            { icon: <Shapes className="w-4 h-4" />,  label: 'Forma', desc: 'círculo=A · cuadrado=B · triángulo=C · estrella=D' },
            { icon: <Hash className="w-4 h-4" />,    label: 'Cantidad', desc: '1=A · 2=B · 3=C · 4=D' },
          ].map(r => (
            <div key={r.label} className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-lg bg-brand-surface">
              <span className="text-brand-primary">{r.icon}</span>
              <span className="text-xs font-semibold text-brand-primary font-sans">{r.label}</span>
              <span className="text-[10px] text-text-muted font-sans">{r.desc}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 px-4 py-3 bg-state-warning-subtle rounded-lg max-w-sm">
          <HelpCircle className="w-4 h-4 text-state-warning shrink-0" />
          <p className="text-xs text-state-warning font-sans">
            La regla puede cambiar de repente. Si empiezas a fallar mucho seguido, ¡prueba una estrategia diferente!
          </p>
        </div>

        <Button onClick={startGame} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Fin ─────────────────────────────────────────────────────────────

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

  // ── RENDER: Jugando / Feedback ──────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* HUD */}
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <Badge
          label={`Intento ${trialIndex + 1} / ${TOTAL_TRIALS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex gap-2">
          <Badge
            label={`${accuracy}% aciertos`}
            variant={accuracy >= 70 ? 'green' : accuracy >= 40 ? 'yellow' : 'red'}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
          <Badge
            label={`Racha: ${consecutiveHits}✓`}
            variant={consecutiveHits >= 4 ? 'green' : 'gray'}
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Feedback banner */}
      {fase === 'feedback' && lastFeedback && (
        <div
          className={`
            flex items-center gap-3 px-4 py-3 rounded-lg
            transition-all duration-200
            ${lastFeedback === 'correct'
              ? 'bg-state-success-subtle text-state-success'
              : 'bg-state-error-subtle text-state-error'}
          `}
        >
          {lastFeedback === 'correct'
            ? <CheckCircle2 className="w-5 h-5 shrink-0" />
            : <XCircle className="w-5 h-5 shrink-0" />
          }
          <div>
            <p className="text-sm font-semibold font-sans">
              {lastFeedback === 'correct' ? '¡Correcto!' : 'Incorrecto'}
            </p>
            {perseverative && (
              <p className="text-xs font-sans opacity-80 flex items-center gap-1">
                <Lightbulb className="w-3 h-3" />
                Puede que la regla haya cambiado
              </p>
            )}
          </div>
        </div>
      )}

      {/* Reference piles header */}
      <div className="text-center">
        <p className="text-xs text-text-muted font-sans uppercase tracking-widest">
          Carta actual — elige un montón
        </p>
      </div>

      {/* Current card */}
      <div className="flex justify-center">
        <div className={`
          transition-all duration-200
          ${fase === 'feedback'
            ? lastFeedback === 'correct' ? 'scale-105' : 'scale-95 opacity-60'
            : 'scale-100'
          }
        `}>
          <GameCard card={currentCard} size="lg" />
        </div>
      </div>

      {/* Piles grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
        {PILES.map(pile => {
          const ref = REFERENCE_CARDS[pile];
          return (
            <button
              key={pile}
              onClick={() => handlePileClick(pile)}
              disabled={fase === 'feedback'}
              className={`
                flex flex-col items-center gap-2 p-3 rounded-xl border-2
                transition-all duration-150 select-none
                focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary
                ${fase === 'feedback'
                  ? 'border-border-line opacity-50 cursor-not-allowed'
                  : 'border-border-line hover:border-brand-primary hover:bg-brand-surface hover:shadow-md cursor-pointer active:scale-95'
                }
                bg-bg-card
              `}
            >
              {/* Pile label */}
              <span className="text-xs font-bold text-text-muted font-sans uppercase tracking-widest">
                Montón {pile}
              </span>
              {/* Reference card (small) */}
              <GameCard card={ref} size="sm" />
              {/* Reference attributes */}
              <div className="flex flex-col items-center gap-0.5">
                <div
                  className={`w-3 h-3 rounded-full ${COLOR_BG_SOLID[ref.color]}`}
                  title={ref.color}
                />
                <span className="text-[10px] text-text-muted font-sans">{ref.count} {ref.shape}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mini stats footer */}
      <div className="flex gap-3 justify-center flex-wrap mt-1 pt-3 border-t border-border-line">
        <div className="flex items-center gap-1.5 text-xs text-text-muted font-sans">
          <Target className="w-3.5 h-3.5" />
          <span>Correctas: <strong className="text-text-main">{correctSoFar}</strong></span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-text-muted font-sans">
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Precisión: <strong className="text-text-main">{accuracy}%</strong></span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-text-muted font-sans">
          <Shuffle className="w-3.5 h-3.5" />
          <span>Reglas descubiertas: <strong className="text-text-main">{rulePhases.length}</strong></span>
        </div>
      </div>
    </div>
  );
};

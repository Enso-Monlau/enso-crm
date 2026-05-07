import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card }   from '../../ui/Card';
import { Badge }  from '../../ui/Badge';
import {
  Timer, ChevronRight, AlertTriangle, RotateCcw,
  Repeat, Zap, Hash, Mic, MicOff, CheckCircle2, XCircle, HelpCircle,
} from 'lucide-react';

// ─── Web Speech API types ─────────────────────────────────────────────────────

declare global {
  interface Window {
    SpeechRecognition:       typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COLS        = 5;
const ROWS        = 5;
const TOTAL_ITEMS = COLS * ROWS;

// How long (ms) to wait for speech before surfacing evaluator confirmation
const SPEECH_TIMEOUT_MS = 4000;

// ─── Matrix definitions ───────────────────────────────────────────────────────

type MatrixMode = 'letras' | 'numeros' | 'simbolos';

const POOLS: Record<MatrixMode, string[]> = {
  letras:   ['a', 'd', 'o', 's', 'p'],
  numeros:  ['2', '4', '6', '7', '9'],
  simbolos: ['★', '●', '▲', '■', '◆'],
};

// Accepted spoken forms for each item
const SPEECH_LABELS: Record<MatrixMode, Record<string, string[]>> = {
  letras: {
    a: ['a'],
    d: ['de', 'd'],
    o: ['o'],
    s: ['ese', 's'],
    p: ['pe', 'p'],
  },
  numeros: {
    '2': ['dos', '2'],
    '4': ['cuatro', '4'],
    '6': ['seis', '6'],
    '7': ['siete', '7'],
    '9': ['nueve', '9'],
  },
  simbolos: {
    '★': ['estrella'],
    '●': ['círculo', 'circulo', 'punto'],
    '▲': ['triángulo', 'triangulo'],
    '■': ['cuadrado'],
    '◆': ['rombo', 'diamante'],
  },
};

function buildMatrix(mode: MatrixMode): string[] {
  const pool  = POOLS[mode];
  const items = [...pool, ...pool, ...pool, ...pool, ...pool];
  for (let i = items.length - 1; i > 0; i--) {
    let j: number, attempts = 0;
    do {
      j = Math.floor(Math.random() * (i + 1));
      attempts++;
    } while (items[j] === items[i - 1] && attempts < 10);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function normalise(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function speechMatchesItem(transcripts: string[], item: string, mode: MatrixMode): boolean {
  const accepted = (SPEECH_LABELS[mode][item] ?? [item]).map(normalise);
  return transcripts.some(t => accepted.some(a => normalise(t).includes(a)));
}

// ─── Types ────────────────────────────────────────────────────────────────────

type SpeechStatus = 'idle' | 'listening' | 'correct' | 'wrong' | 'timeout' | 'unsupported';
type ConfirmStatus = 'confirmed_correct' | 'confirmed_wrong';

interface ItemEvent {
  index:             number;
  item:              string;
  timestamp:         number;
  heard:             string | null;
  speechCorrect:     boolean | null;
  evaluatorDecision: ConfirmStatus;
  error:             boolean;
  autocorrected:     boolean;
}

interface RowStat {
  row:          number;
  timeMs:       number;
  errors:       number;
  autocorrected: number;
}

interface GameSummary {
  gameType: string;
  mode:     MatrixMode;
  summary: {
    totalTimeMs:        number;
    averageItemTimeMs:  number;
    errors:             number;
    autocorrections:    number;
    speechAccuracy:     number;
    rowStats:           RowStat[];
    rhythmCv:           number;
  };
  events: ItemEvent[];
}

interface RANGameProps {
  onGameComplete: (result: GameSummary) => void;
}

// ─── Mode meta ────────────────────────────────────────────────────────────────

const MODE_META: Record<MatrixMode, { label: string; desc: string; icon: React.ReactNode }> = {
  letras:   { label: 'Letras',   desc: 'Nombra cada letra en voz alta',   icon: <span className="font-bold text-base">Aa</span> },
  numeros:  { label: 'Números',  desc: 'Di cada número en voz alta',      icon: <Hash className="w-4 h-4" /> },
  simbolos: { label: 'Símbolos', desc: 'Nombra cada símbolo en voz alta', icon: <span className="font-bold text-base">★</span> },
};

// ─── Component ────────────────────────────────────────────────────────────────

export const RANGame: React.FC<RANGameProps> = ({ onGameComplete }) => {
  const [fase,    setFase]    = useState<'instrucciones' | 'eligiendo' | 'jugando' | 'fin'>('instrucciones');
  const [mode,    setMode]    = useState<MatrixMode>('letras');
  const [matrix,  setMatrix]  = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [events,  setEvents]  = useState<ItemEvent[]>([]);

  const [speechStatus,       setSpeechStatus]       = useState<SpeechStatus>('idle');
  const [heardText,          setHeardText]           = useState<string | null>(null);
  const [needsConfirm,       setNeedsConfirm]        = useState(false);
  const [pendingError,       setPendingError]        = useState(false);
  const [pendingAutocorrect, setPendingAutocorrect]  = useState(false);
  const [elapsed,            setElapsed]             = useState(0);

  const startTimeRef     = useRef(0);
  const timerRef         = useRef<ReturnType<typeof setInterval> | null>(null);
  const eventsRef        = useRef<ItemEvent[]>([]);
  const recognitionRef   = useRef<SpeechRecognition | null>(null);
  const speechTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRef       = useRef(0);
  const modeRef          = useRef<MatrixMode>('letras');
  const matrixRef        = useRef<string[]>([]);
  const heardRef         = useRef<string | null>(null);
  const speechStatusRef  = useRef<SpeechStatus>('idle');

  useEffect(() => { eventsRef.current     = events;        }, [events]);
  useEffect(() => { currentRef.current    = current;       }, [current]);
  useEffect(() => { modeRef.current       = mode;          }, [mode]);
  useEffect(() => { matrixRef.current     = matrix;        }, [matrix]);
  useEffect(() => { heardRef.current      = heardText;     }, [heardText]);
  useEffect(() => { speechStatusRef.current = speechStatus; }, [speechStatus]);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // ── Live timer ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (fase !== 'jugando') return;
    timerRef.current = setInterval(() => setElapsed(Date.now() - startTimeRef.current), 100);
    return () => clearInterval(timerRef.current!);
  }, [fase]);

  // ── Start listening for a single item ───────────────────────────────────
  const startListening = useCallback(() => {
    if (!speechSupported) {
      setSpeechStatus('unsupported');
      setNeedsConfirm(true);
      return;
    }

    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch {} }

    const SpeechRec = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    const rec       = new SpeechRec();
    rec.lang            = 'es-ES';
    rec.continuous      = false;
    rec.interimResults  = false;
    rec.maxAlternatives = 5;
    recognitionRef.current = rec;

    setSpeechStatus('listening');
    setHeardText(null);
    setNeedsConfirm(false);

    speechTimeoutRef.current = setTimeout(() => {
      if (speechStatusRef.current === 'listening') {
        try { rec.abort(); } catch {}
        setSpeechStatus('timeout');
        setNeedsConfirm(true);
      }
    }, SPEECH_TIMEOUT_MS);

    rec.onresult = (e) => {
      clearTimeout(speechTimeoutRef.current!);
      const transcripts: string[] = [];
      for (let i = 0; i < e.results.length; i++)
        for (let j = 0; j < e.results[i].length; j++)
          transcripts.push(e.results[i][j].transcript);

      const best    = transcripts[0] ?? '';
      setHeardText(best);
      heardRef.current = best;

      const item    = matrixRef.current[currentRef.current];
      const correct = speechMatchesItem(transcripts, item, modeRef.current);
      setSpeechStatus(correct ? 'correct' : 'wrong');
      setNeedsConfirm(true);
    };

    rec.onerror = () => {
      clearTimeout(speechTimeoutRef.current!);
      setSpeechStatus('timeout');
      setNeedsConfirm(true);
    };

    rec.onend = () => {
      if (speechStatusRef.current === 'listening') {
        clearTimeout(speechTimeoutRef.current!);
        setSpeechStatus('timeout');
        setNeedsConfirm(true);
      }
    };

    try { rec.start(); } catch {
      setSpeechStatus('unsupported');
      setNeedsConfirm(true);
    }
  }, [speechSupported]);

  // Restart recognition on each new item
  useEffect(() => {
    if (fase !== 'jugando') return;
    startListening();
    return () => {
      clearTimeout(speechTimeoutRef.current!);
      if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}
    };
  }, [current, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Start game ──────────────────────────────────────────────────────────
  const startGame = useCallback((selectedMode: MatrixMode) => {
    const mat = buildMatrix(selectedMode);
    setMode(selectedMode);
    modeRef.current   = selectedMode;
    setMatrix(mat);
    matrixRef.current = mat;
    setCurrent(0);
    setEvents([]);
    eventsRef.current = [];
    setPendingError(false);
    setPendingAutocorrect(false);
    setElapsed(0);
    startTimeRef.current = Date.now();
    setFase('jugando');
  }, []);

  // ── Evaluator confirms item ─────────────────────────────────────────────
  const advance = useCallback((decision: ConfirmStatus) => {
    clearTimeout(speechTimeoutRef.current!);
    if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}

    const now  = Date.now();
    const tsMs = now - startTimeRef.current;
    const idx  = currentRef.current;
    const item = matrixRef.current[idx];

    const speechWasCorrect =
      speechStatusRef.current === 'correct' ? true  :
      speechStatusRef.current === 'wrong'   ? false : null;

    const event: ItemEvent = {
      index:             idx,
      item,
      timestamp:         tsMs,
      heard:             heardRef.current,
      speechCorrect:     speechWasCorrect,
      evaluatorDecision: decision,
      error:             decision === 'confirmed_wrong' || pendingError,
      autocorrected:     pendingAutocorrect,
    };

    const newEvents = [...eventsRef.current, event];
    setEvents(newEvents);
    eventsRef.current = newEvents;
    setPendingError(false);
    setPendingAutocorrect(false);
    setNeedsConfirm(false);
    setSpeechStatus('idle');

    if (idx + 1 >= TOTAL_ITEMS) {
      clearInterval(timerRef.current!);
      const totalTimeMs = now - startTimeRef.current;
      setFase('fin');

      const rowStats: RowStat[] = [];
      let prevRowEnd = 0;
      for (let r = 0; r < ROWS; r++) {
        const rowEvs   = newEvents.slice(r * COLS, (r + 1) * COLS);
        const rowEndTs = rowEvs[rowEvs.length - 1]?.timestamp ?? 0;
        rowStats.push({
          row:          r + 1,
          timeMs:       rowEndTs - prevRowEnd,
          errors:       rowEvs.filter(e => e.error).length,
          autocorrected: rowEvs.filter(e => e.autocorrected).length,
        });
        prevRowEnd = rowEndTs;
      }

      const rowTimes = rowStats.map(r => r.timeMs);
      const mean     = rowTimes.reduce((a, b) => a + b, 0) / rowTimes.length;
      const stddev   = Math.sqrt(rowTimes.reduce((a, b) => a + (b - mean) ** 2, 0) / rowTimes.length);
      const cv       = mean > 0 ? Math.round((stddev / mean) * 100) : 0;

      const withSpeech = newEvents.filter(e => e.speechCorrect !== null);
      const speechAcc  = withSpeech.length
        ? Math.round(withSpeech.filter(e => e.speechCorrect).length / withSpeech.length * 100)
        : 0;

      setTimeout(() => onGameComplete({
        gameType: 'ran',
        mode:     modeRef.current,
        summary: {
          totalTimeMs,
          averageItemTimeMs: Math.round(totalTimeMs / TOTAL_ITEMS),
          errors:            newEvents.filter(e => e.error).length,
          autocorrections:   newEvents.filter(e => e.autocorrected).length,
          speechAccuracy:    speechAcc,
          rowStats,
          rhythmCv:          cv,
        },
        events: newEvents,
      }), 0);
    } else {
      setCurrent(c => c + 1);
    }
  }, [pendingError, pendingAutocorrect, onGameComplete]);

  const toggleError       = () => setPendingError(e => !e);
  const toggleAutocorrect = () => setPendingAutocorrect(a => !a);

  const elapsedSec    = (elapsed / 1000).toFixed(1);
  const completedRows = Math.floor(current / COLS);
  const progress      = Math.round((current / TOTAL_ITEMS) * 100);
  const currentRow    = Math.floor(current / COLS);

  const micColor =
    speechStatus === 'listening'   ? 'text-brand-primary' :
    speechStatus === 'correct'     ? 'text-state-success' :
    speechStatus === 'wrong'       ? 'text-state-error'   :
    speechStatus === 'timeout'     ? 'text-state-warning' : 'text-text-muted';

  // ─── RENDER: instrucciones ────────────────────────────────────────────────
  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">RAN</h2>
          <p className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
            Nombrado Rápido Automatizado
          </p>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto pt-1">
            Di en voz alta cada ítem de izquierda a derecha, fila por fila,
            lo más rápido posible. El micrófono escucha tu respuesta y el evaluador
            confirma si es correcta.
          </p>
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Zap className="w-6 h-6 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Ítems</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ITEMS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-6 h-6 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Filas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{ROWS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Mic className="w-6 h-6 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Micrófono</span>
            <span className="text-sm font-bold text-brand-primary font-sans">
              {speechSupported ? 'Disponible' : 'No soportado'}
            </span>
          </Card>
        </div>

        {!speechSupported && (
          <div className="flex items-start gap-2 px-4 py-3 rounded-lg bg-state-warning-subtle text-state-warning text-sm font-sans max-w-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Tu navegador no soporta reconocimiento de voz. El evaluador confirmará cada ítem manualmente.</span>
          </div>
        )}

        <Button onClick={() => setFase('eligiendo')} className="px-8 h-11 text-base">
          Elegir tipo de matriz
        </Button>
      </div>
    );
  }

  // ─── RENDER: eligiendo modo ───────────────────────────────────────────────
  if (fase === 'eligiendo') {
    return (
      <div className="flex flex-col items-center justify-center gap-6 min-h-96 p-6">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold text-text-main font-sans">¿Qué tipo de matriz?</h2>
          <p className="text-text-muted text-sm font-sans">Elige el conjunto de ítems a nombrar</p>
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          {(Object.entries(MODE_META) as [MatrixMode, typeof MODE_META[MatrixMode]][]).map(([key, m]) => (
            <button
              key={key}
              onClick={() => startGame(key)}
              className="flex items-center gap-4 px-5 py-4 rounded-xl border-2 border-border-line bg-bg-card hover:border-brand-primary hover:bg-brand-surface transition-all group"
            >
              <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-brand-surface text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-all">
                {m.icon}
              </span>
              <div className="text-left">
                <div className="font-semibold text-text-main font-sans text-sm">{m.label}</div>
                <div className="text-text-muted font-sans text-xs">{m.desc}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-text-muted ml-auto group-hover:text-brand-primary transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ─── RENDER: fin ─────────────────────────────────────────────────────────
  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <span className="text-5xl">🏁</span>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ─── RENDER: jugando ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`${current + 1} / ${TOTAL_ITEMS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex items-center gap-3">
          {/* Mic status */}
          <div className={`flex items-center gap-1.5 ${micColor}`}>
            {speechStatus === 'unsupported' || speechStatus === 'idle'
              ? <MicOff className="w-4 h-4" />
              : <Mic className={`w-4 h-4 ${speechStatus === 'listening' ? 'animate-pulse' : ''}`} />
            }
            <span className="text-xs font-medium font-sans">
              {speechStatus === 'listening'   ? 'Escuchando…'    :
               speechStatus === 'correct'     ? 'Reconocido ✓'  :
               speechStatus === 'wrong'       ? 'No coincide'   :
               speechStatus === 'timeout'     ? 'Sin respuesta' :
               speechStatus === 'unsupported' ? 'Sin mic'       : ''}
            </span>
          </div>
          {/* Timer */}
          <div className="flex items-center gap-1 text-text-muted">
            <Timer className="w-3.5 h-3.5" />
            <span className="text-sm font-semibold tabular-nums font-sans text-text-body">{elapsedSec}s</span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Matrix */}
      <Card noPadding className="w-full p-4">
        <div className="w-full flex flex-col gap-2">
          {Array.from({ length: ROWS }, (_, rowIdx) => (
            <div
              key={rowIdx}
              className={[
                'flex gap-2 justify-between px-1 py-0.5 rounded-lg transition-colors duration-200',
                rowIdx === currentRow ? 'bg-brand-surface' : '',
              ].join(' ')}
            >
              {Array.from({ length: COLS }, (_, colIdx) => {
                const idx      = rowIdx * COLS + colIdx;
                const item     = matrix[idx];
                const isActive = idx === current;
                const isDone   = idx < current;
                const ev       = isDone ? eventsRef.current.find(e => e.index === idx) : undefined;

                return (
                  <div
                    key={colIdx}
                    className={[
                      'relative flex items-center justify-center w-12 h-12 rounded-lg',
                      'text-xl font-bold font-sans select-none transition-all duration-150',
                      isActive  ? 'bg-brand-primary text-white shadow-md scale-110 ring-2 ring-brand-primary/30'
                      : isDone  ? 'bg-transparent text-text-muted/40'
                                : 'bg-transparent text-text-main opacity-60',
                    ].join(' ')}
                  >
                    {item}
                    {ev?.error && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-state-error text-white text-[8px] flex items-center justify-center font-bold">✗</span>
                    )}
                    {ev?.autocorrected && !ev.error && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-state-warning text-white text-[8px] flex items-center justify-center font-bold">~</span>
                    )}
                    {isDone && !ev?.error && !ev?.autocorrected && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-state-success text-white text-[8px] flex items-center justify-center font-bold">✓</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

      {/* Active item display + what was heard */}
      <div className="flex items-center justify-center gap-5">
        <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-brand-primary text-white text-5xl font-bold font-sans shadow-lg select-none">
          {matrix[current]}
        </div>
        {heardText && (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-text-muted font-sans uppercase tracking-wide">Escuchado</span>
            <span className={`text-lg font-semibold font-sans ${speechStatus === 'correct' ? 'text-state-success' : 'text-state-error'}`}>
              "{heardText}"
            </span>
          </div>
        )}
      </div>

      {/* While listening nudge */}
      {!needsConfirm && speechStatus === 'listening' && (
        <div className="flex items-center justify-center gap-2 text-text-muted text-sm font-sans py-1">
          <Mic className="w-4 h-4 animate-pulse text-brand-primary" />
          <span>Escuchando respuesta del alumno…</span>
        </div>
      )}

      {/* Evaluator confirmation panel */}
      {needsConfirm && (
        <Card className="w-full gap-3">
          <div className="flex items-start gap-2 text-sm font-sans text-text-main w-full">
            <HelpCircle className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <span className="font-medium">
              {speechStatus === 'timeout' || speechStatus === 'unsupported'
                ? 'No se detectó respuesta. ¿Lo dijo correctamente?'
                : speechStatus === 'correct'
                  ? <>El micrófono detectó <strong>"{heardText}"</strong>. ¿Confirmar como correcto?</>
                  : <>Se escuchó <strong>"{heardText ?? '—'}"</strong>, no coincide con <strong>"{matrix[current]}"</strong>. ¿Fue correcto igualmente?</>
              }
            </span>
          </div>

          {/* Optional flags before confirming */}
          <div className="flex gap-2">
            <button
              onClick={toggleError}
              className={[
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold font-sans transition-all',
                pendingError
                  ? 'bg-state-error-subtle border-state-error text-state-error'
                  : 'bg-bg-card border-border-line text-text-muted hover:border-state-error/50',
              ].join(' ')}
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Error
            </button>
            <button
              onClick={toggleAutocorrect}
              className={[
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold font-sans transition-all',
                pendingAutocorrect
                  ? 'bg-state-warning-subtle border-state-warning text-state-warning'
                  : 'bg-bg-card border-border-line text-text-muted hover:border-state-warning/50',
              ].join(' ')}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Autocorrección
            </button>
          </div>

          {/* Confirm buttons */}
          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              onClick={() => advance('confirmed_correct')}
              className="flex items-center justify-center gap-2 min-h-12 rounded-lg border-2 border-state-success/40 bg-state-success-subtle text-state-success font-semibold font-sans text-sm transition-all hover:bg-state-success/15 active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" /> Correcto
            </button>
            <button
              onClick={() => advance('confirmed_wrong')}
              className="flex items-center justify-center gap-2 min-h-12 rounded-lg border-2 border-state-error/40 bg-state-error-subtle text-state-error font-semibold font-sans text-sm transition-all hover:bg-state-error/15 active:scale-95"
            >
              <XCircle className="w-4 h-4" /> Incorrecto
            </button>
          </div>
        </Card>
      )}

      {/* Completed rows summary */}
      {completedRows > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {Array.from({ length: completedRows }, (_, i) => {
            const rowErrors = eventsRef.current
              .slice(i * COLS, (i + 1) * COLS)
              .filter(e => e.error).length;
            return (
              <Badge
                key={i}
                label={`F${i + 1}${rowErrors > 0 ? ` · ${rowErrors}✗` : ''}`}
                variant={rowErrors > 0 ? 'red' : 'green'}
                withDot={false}
                className="h-6 px-2.5 text-xs"
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

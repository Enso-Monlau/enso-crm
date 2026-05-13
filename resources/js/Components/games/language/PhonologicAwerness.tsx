import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';

import {
  Repeat,
  Timer,
  CheckSquare,
  Music2,
  Waves,
  Replace,
  Ear,
  PartyPopper,
  CheckCircle,
  XCircle,
  Trophy,
} from 'lucide-react';

import { FonologiaResult } from '@/../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 12;
const TIME_PER_ROUND = 20;

// ─── Data ─────────────────────────────────────────────────────────────────────

const RIMAS_DATA: { a: string; b: string; riman: boolean }[] = [
  { a: 'casa', b: 'tasa', riman: true },
  { a: 'luna', b: 'cuna', riman: true },
  { a: 'gato', b: 'plato', riman: true },
  { a: 'pato', b: 'mesa', riman: false },
  { a: 'flor', b: 'calor', riman: true },
  { a: 'nieve', b: 'lluvia', riman: false },
  { a: 'camión', b: 'avión', riman: true },
  { a: 'árbol', b: 'vuelo', riman: false },
  { a: 'ratón', b: 'botón', riman: true },
  { a: 'libro', b: 'tigre', riman: false },
];

const SILABAS_DATA: { palabra: string; silabas: number }[] = [
  { palabra: 'sol', silabas: 1 },
  { palabra: 'casa', silabas: 2 },
  { palabra: 'camino', silabas: 3 },
  { palabra: 'mariposa', silabas: 4 },
  { palabra: 'elefante', silabas: 4 },
  { palabra: 'pan', silabas: 1 },
  { palabra: 'ventana', silabas: 3 },
  { palabra: 'mar', silabas: 1 },
  { palabra: 'murciélago', silabas: 4 },
  { palabra: 'bicicleta', silabas: 4 },
];

const SUSTITUCION_DATA: {
  original: string;
  instruccion: string;
  opciones: string[];
  correcta: string;
}[] = [
  {
    original: 'CASA',
    instruccion: 'Cambia la /k/ por /m/',
    opciones: ['masa', 'pasa', 'lasa', 'nasa'],
    correcta: 'masa',
  },
  {
    original: 'PATO',
    instruccion: 'Cambia la /p/ por /g/',
    opciones: ['dato', 'gato', 'rato', 'nato'],
    correcta: 'gato',
  },
  {
    original: 'SOL',
    instruccion: 'Cambia la /s/ por /r/',
    opciones: ['col', 'rol', 'pol', 'mol'],
    correcta: 'rol',
  },
  {
    original: 'MESA',
    instruccion: 'Cambia la /m/ por /p/',
    opciones: ['besa', 'sesa', 'pesa', 'desa'],
    correcta: 'pesa',
  },
  {
    original: 'BOCA',
    instruccion: 'Cambia la /b/ por /l/',
    opciones: ['roca', 'loca', 'soca', 'foca'],
    correcta: 'loca',
  },
  {
    original: 'TREN',
    instruccion: 'Cambia la /t/ por /f/',
    opciones: ['bren', 'gren', 'fren', 'mren'],
    correcta: 'fren',
  },
];

const SIMILITUD_DATA: {
  a: string;
  b: string;
  parecidas: boolean;
}[] = [
  { a: 'vaca', b: 'baca', parecidas: true },
  { a: 'cama', b: 'gama', parecidas: true },
  { a: 'polo', b: 'bolo', parecidas: true },
  { a: 'toro', b: 'libro', parecidas: false },
  { a: 'cera', b: 'sera', parecidas: true },
  { a: 'vuelo', b: 'suelo', parecidas: true },
  { a: 'mesa', b: 'piso', parecidas: false },
  { a: 'pino', b: 'fino', parecidas: true },
  { a: 'gorra', b: 'silla', parecidas: false },
  { a: 'coser', b: 'cocer', parecidas: true },
];

// ─── Types ────────────────────────────────────────────────────────────────────

type TaskType =
  | 'rima'
  | 'silabas'
  | 'sustitucion'
  | 'similitud';

interface RoundResult {
  ronda: number;
  tarea: TaskType;
  correcto: boolean;
  timeout: boolean;
  tiempoUsado: number;
}

interface FonologiaGameProps {
  onGameComplete: (result: FonologiaResult) => void;
}

// ─── Task metadata ────────────────────────────────────────────────────────────

const TASK_META: Record<
  TaskType,
  {
    label: string;
    color: string;
    icon: React.ReactNode;
    desc: string;
  }
> = {
  rima: {
    label: 'Rima',
    color: 'blue',
    icon: <Music2 className="w-4 h-4" />,
    desc: '¿Terminan igual las dos palabras?',
  },

  silabas: {
    label: 'Sílabas',
    color: 'green',
    icon: <Waves className="w-4 h-4" />,
    desc: '¿Cuántos golpes tiene la palabra?',
  },

  sustitucion: {
    label: 'Sustitución',
    color: 'yellow',
    icon: <Replace className="w-4 h-4" />,
    desc: 'Cambia un sonido y elige la nueva palabra',
  },

  similitud: {
    label: 'Similitud',
    color: 'gray',
    icon: <Ear className="w-4 h-4" />,
    desc: '¿Suenan parecido estas palabras?',
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildSequence(): TaskType[] {
  const types: TaskType[] = [
    'rima',
    'silabas',
    'sustitucion',
    'similitud',
  ];

  const seq: TaskType[] = [];

  types.forEach(t => {
    for (let i = 0; i < 3; i++) {
      seq.push(t);
    }
  });

  return seq.sort(() => Math.random() - 0.5);
}

// ─── Component ────────────────────────────────────────────────────────────────

export const PhonologicAwerness: React.FC<
  FonologiaGameProps
> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<
    'instrucciones' | 'jugando' | 'fin'
  >('instrucciones');

  const [sequence] = useState<TaskType[]>(buildSequence);

  const [ronda, setRonda] = useState(0);

  const [tiempo, setTiempo] = useState(TIME_PER_ROUND);

  const [resultados, setResultados] = useState<
    RoundResult[]
  >([]);

  // ── Used indexes ─────────────────────────────────────────────────────────

  const usedRimaIdx = useRef<number[]>([]);
  const usedSilabasIdx = useRef<number[]>([]);
  const usedSustitucionIdx = useRef<number[]>([]);
  const usedSimilitudIdx = useRef<number[]>([]);

  // ── Current task data ────────────────────────────────────────────────────

  const [rimaQ, setRimaQ] = useState(RIMAS_DATA[0]);

  const [silabasQ, setSilabasQ] = useState(
    SILABAS_DATA[0],
  );

  const [sustitucionQ, setSustitucionQ] = useState(
    SUSTITUCION_DATA[0],
  );

  const [similitudQ, setSimilitudQ] = useState(
    SIMILITUD_DATA[0],
  );

  // ── Refs ─────────────────────────────────────────────────────────────────

  const timerRef =
    useRef<ReturnType<typeof setInterval> | null>(null);

  const tiempoRef = useRef(TIME_PER_ROUND);

  const startTimeRef = useRef(Date.now());

  const gameStartRef = useRef<number>(0);

  // ── Helpers ──────────────────────────────────────────────────────────────

  function pickUnused<T>(
    arr: T[],
    used: number[],
  ): { item: T; idx: number } {
    const available = arr
      .map((_, i) => i)
      .filter(i => !used.includes(i));

    const pool = available.length
      ? available
      : arr.map((_, i) => i);

    const idx =
      pool[Math.floor(Math.random() * pool.length)];

    return {
      item: arr[idx],
      idx,
    };
  }

  // ── Prepare round ────────────────────────────────────────────────────────

  const prepareRound = useCallback(
    (r: number) => {
      const task = sequence[r];

      if (task === 'rima') {
        const { item, idx } = pickUnused(
          RIMAS_DATA,
          usedRimaIdx.current,
        );

        usedRimaIdx.current.push(idx);

        setRimaQ(item);
      } else if (task === 'silabas') {
        const { item, idx } = pickUnused(
          SILABAS_DATA,
          usedSilabasIdx.current,
        );

        usedSilabasIdx.current.push(idx);

        setSilabasQ(item);
      } else if (task === 'sustitucion') {
        const { item, idx } = pickUnused(
          SUSTITUCION_DATA,
          usedSustitucionIdx.current,
        );

        usedSustitucionIdx.current.push(idx);

        setSustitucionQ(item);
      } else {
        const { item, idx } = pickUnused(
          SIMILITUD_DATA,
          usedSimilitudIdx.current,
        );

        usedSimilitudIdx.current.push(idx);

        setSimilitudQ(item);
      }

      setTiempo(TIME_PER_ROUND);

      tiempoRef.current = TIME_PER_ROUND;

      startTimeRef.current = Date.now();
    },
    [sequence],
  );

  // ── Timer ────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (fase !== 'jugando') return;

    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);

          handleAnswer(null);

          return 0;
        }

        tiempoRef.current = t - 1;

        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current!);
  }, [ronda, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Start game ───────────────────────────────────────────────────────────

  const empezarJuego = () => {
    setRonda(0);

    setResultados([]);

    gameStartRef.current = Date.now();

    prepareRound(0);

    setFase('jugando');
  };

  // ── Handle answer ────────────────────────────────────────────────────────

  const handleAnswer = (correcto: boolean | null) => {
    clearInterval(timerRef.current!);

    const isTimeout = correcto === null;

    const isCorrect = correcto === true;

    const tiempoUsado = Math.round(
      (Date.now() - startTimeRef.current) / 1000,
    );

    setResultados(prev => {
      const nuevoRes: RoundResult = {
        ronda: ronda + 1,
        tarea: sequence[ronda],
        correcto: isCorrect,
        timeout: isTimeout,
        tiempoUsado,
      };

      const nuevos = [...prev, nuevoRes];

      if (ronda + 1 >= TOTAL_ROUNDS) {
        setFase('fin');

        const byTask =
          {} as Record<
            TaskType,
            { total: number; correctas: number }
          >;

        (
          [
            'rima',
            'silabas',
            'sustitucion',
            'similitud',
          ] as TaskType[]
        ).forEach(t => {
          const filtered = nuevos.filter(
            r => r.tarea === t,
          );

          byTask[t] = {
            total: filtered.length,
            correctas: filtered.filter(r => r.correcto)
              .length,
          };
        });

        setTimeout(() => {
          onGameComplete({
            numErrors: nuevos.filter(r => !r.correcto)
              .length,

            duration:
              Date.now() - gameStartRef.current,

            detail: [
              {
                gameType: 'fonologia',

                totalAnswers: nuevos.length,

                correctAnswers: nuevos.filter(
                  r => r.correcto,
                ).length,

                accuracy: Math.round(
                  (nuevos.filter(r => r.correcto)
                    .length /
                    nuevos.length) *
                    100,
                ),

                averageResponseTime: Math.round(
                  nuevos.reduce(
                    (s, r) => s + r.tiempoUsado,
                    0,
                  ) / nuevos.length,
                ),

                byTask,

                detailedResults: nuevos,
              },
            ],
          });
        }, 0);
      } else {
        const next = ronda + 1;

        setTimeout(() => {
          setRonda(next);

          prepareRound(next);

          setFase('jugando');
        }, 150);
      }

      return nuevos;
    });
  };

  // ── Derived ──────────────────────────────────────────────────────────────

  const timerVariant =
    tiempo <= 5
      ? 'red'
      : tiempo <= 12
        ? 'yellow'
        : 'blue';

  const currentTask = sequence[ronda];

  const meta = TASK_META[currentTask];

  // ── Instructions ─────────────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">
            Conciencia Fonológica
          </h2>

          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Vas a escuchar y leer palabras. En cada pregunta
            tendrás que fijarte en sus <strong className="text-text-main">sonidos</strong>:
            si riman, cuántas sílabas tienen o cómo suenan.
            ¡Responde antes de que se acabe el tiempo!
          </p>
        </div>

        <div className="flex gap-3 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-6 h-6 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Rondas
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {TOTAL_ROUNDS}
            </span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <Timer className="w-6 h-6 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo / ronda
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {TIME_PER_ROUND}s
            </span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <CheckSquare className="w-6 h-6 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tipos de tarea
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              4
            </span>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
          {(
            Object.entries(TASK_META) as [
              TaskType,
              typeof TASK_META[TaskType],
            ][]
          ).map(([key, m]) => (
            <div
              key={key}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-brand-surface text-brand-primary text-xs font-medium font-sans"
            >
              {m.icon}

              <div>
                <div className="font-semibold">
                  {m.label}
                </div>

                <div className="text-brand-primary/70 font-normal leading-tight">
                  {m.desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button
          onClick={empezarJuego}
          className="px-8 h-11 text-base"
        >
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── Finished ─────────────────────────────────────────────────────────────

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── Playing ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header */}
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
      </div>

      {/* Progress */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{
            width: `${(tiempo / TIME_PER_ROUND) * 100}%`,
          }}
        />
      </div>

      {/* Task chip */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-surface text-brand-primary text-xs font-semibold font-sans w-fit">
        {meta.icon}

        <span>{meta.label}</span>

        <span className="text-brand-primary/50">·</span>

        <span className="font-normal text-brand-primary/80">
          {meta.desc}
        </span>
      </div>

      {/* Tasks */}
      {currentTask === 'rima' && (
        <RimaTask
          q={rimaQ}
          onAnswer={handleAnswer}
        />
      )}

      {currentTask === 'silabas' && (
        <SilabasTask
          q={silabasQ}
          onAnswer={handleAnswer}
        />
      )}

      {currentTask === 'sustitucion' && (
        <SustitucionTask
          q={sustitucionQ}
          onAnswer={handleAnswer}
        />
      )}

      {currentTask === 'similitud' && (
        <SimilitudTask
          q={similitudQ}
          onAnswer={handleAnswer}
        />
      )}
    </div>
  );
};

// ─── Shared components ────────────────────────────────────────────────────────

const WordChip: React.FC<{ word: string }> = ({
  word,
}) => (
  <span className="inline-flex items-center px-4 py-2 rounded-lg bg-brand-surface text-brand-primary text-xl font-bold font-sans tracking-wide shadow-sm">
    {word}
  </span>
);

const YesNoButtons: React.FC<{
  yesLabel: string;
  noLabel: string;
  onAnswer: (v: boolean) => void;
}> = ({ yesLabel, noLabel, onAnswer }) => (
  <div className="grid grid-cols-2 gap-3 pt-2">
    <button
      onClick={() => onAnswer(true)}
      className="flex items-center justify-center gap-2 min-h-14 rounded-lg border-2 border-state-success/40 bg-state-success-subtle text-state-success font-semibold font-sans text-sm transition-all hover:bg-state-success/10 hover:border-state-success active:scale-95"
    >
      <CheckCircle className="w-5 h-5" />

      {yesLabel}
    </button>

    <button
      onClick={() => onAnswer(false)}
      className="flex items-center justify-center gap-2 min-h-14 rounded-lg border-2 border-state-error/40 bg-state-error-subtle text-state-error font-semibold font-sans text-sm transition-all hover:bg-state-error/10 hover:border-state-error active:scale-95"
    >
      <XCircle className="w-5 h-5" />

      {noLabel}
    </button>
  </div>
);

// ─── RIMA ─────────────────────────────────────────────────────────────────────

const RimaTask: React.FC<{
  q: typeof RIMAS_DATA[0];
  onAnswer: (v: boolean) => void;
}> = ({ q, onAnswer }) => (
  <Card className="w-full items-center py-6 gap-5">
    <p className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
      ¿Riman estas palabras?
    </p>

    <div className="flex items-center gap-3 flex-wrap justify-center">
      <WordChip word={q.a} />

      <span className="text-text-muted font-light text-lg">
        ·
      </span>

      <WordChip word={q.b} />
    </div>

    <YesNoButtons
      yesLabel="Sí riman"
      noLabel="No riman"
      onAnswer={c => onAnswer(c === q.riman)}
    />
  </Card>
);

// ─── SÍLABAS ──────────────────────────────────────────────────────────────────

const SilabasTask: React.FC<{
  q: typeof SILABAS_DATA[0];
  onAnswer: (v: boolean) => void;
}> = ({ q, onAnswer }) => {
  const options = Array.from(
    { length: 5 },
    (_, i) => i + 1,
  );

  return (
    <Card className="w-full items-center py-6 gap-5">
      <p className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
        ¿Cuántas sílabas tiene?
      </p>

      <WordChip word={q.palabra} />

      <div className="flex gap-3 flex-wrap justify-center">
        {options.map(n => (
          <button
            key={n}
            onClick={() => onAnswer(n === q.silabas)}
            className="w-14 h-14 rounded-xl border-2 border-border-line bg-bg-card text-text-main font-bold font-sans text-lg transition-all hover:border-brand-primary hover:bg-brand-surface hover:text-brand-primary active:scale-95"
          >
            {n}
          </button>
        ))}
      </div>
    </Card>
  );
};

// ─── SUSTITUCIÓN ──────────────────────────────────────────────────────────────

const SustitucionTask: React.FC<{
  q: typeof SUSTITUCION_DATA[0];
  onAnswer: (v: boolean) => void;
}> = ({ q, onAnswer }) => (
  <Card className="w-full items-center py-5 gap-5">
    <div className="text-center space-y-1">
      <p className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
        Sustitución de fonema
      </p>

      <p className="text-sm text-text-body font-sans">
        {q.instruccion}
      </p>
    </div>

    <WordChip word={q.original} />

    <div className="grid grid-cols-2 gap-3 w-full">
      {q.opciones.map((op, i) => (
        <button
          key={i}
          onClick={() => onAnswer(op === q.correcta)}
          className="flex items-center justify-center min-h-14 rounded-lg border-2 border-border-line bg-bg-card text-text-main font-semibold font-sans text-base capitalize transition-all hover:border-brand-primary hover:bg-brand-surface hover:text-brand-primary active:scale-95"
        >
          {op}
        </button>
      ))}
    </div>
  </Card>
);

// ─── SIMILITUD ────────────────────────────────────────────────────────────────

const SimilitudTask: React.FC<{
  q: typeof SIMILITUD_DATA[0];
  onAnswer: (v: boolean) => void;
}> = ({ q, onAnswer }) => (
  <Card className="w-full items-center py-6 gap-5">
    <p className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
      ¿Suenan parecido?
    </p>

    <div className="flex items-center gap-3 flex-wrap justify-center">
      <WordChip word={q.a} />

      <span className="text-text-muted font-light text-lg">
        ·
      </span>

      <WordChip word={q.b} />
    </div>

    <YesNoButtons
      yesLabel="Sí, parecido"
      noLabel="No, distinto"
      onAnswer={c => onAnswer(c === q.parecidas)}
    />
  </Card>
);

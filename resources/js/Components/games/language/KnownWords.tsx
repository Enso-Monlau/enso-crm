import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Timer, CheckCircle, ArrowRight, Repeat, PartyPopper, Trophy } from 'lucide-react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { KnownWordsResult } from '../../../../schemas/gameSchemas';

const TOTAL_ROUNDS = 5;
const TIME_PER_ROUND = 20;

const WORDS_POOL = {
  real: ['casa', 'perro', 'agua', 'libro', 'mesa', 'árbol', 'niño', 'sol', 'luna', 'ventana', 'jardín', 'nube', 'flor', 'tierra', 'espejo', 'puente'],
  pseudo: ['breno', 'timal', 'freso', 'plino', 'zarte', 'ventala', 'camiso', 'arbolo', 'liembro', 'espilo', 'fremis', 'torbe', 'disvo', 'creno'],
};

interface Word {
  id: string;
  text: string;
  isReal: boolean;
}

interface Decision extends Word {
  userAccepted: boolean;
  correct: boolean;
  responseTime: number;
}

interface KnownWordsProps {
  onGameComplete: (result: KnownWordsResult) => void;
}

export const KnownWords: React.FC<KnownWordsProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [ronda, setRonda] = useState(0);
  const [currentBatch, setCurrentBatch] = useState<Word[]>([]);
  const [decisiones, setDecisiones] = useState<Decision[]>([]);
  const [tiempo, setTiempo] = useState(TIME_PER_ROUND);
  const [flashId, setFlashId] = useState<{ id: string; correct: boolean } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rondaRef = useRef(0);
  const batchRef = useRef<Word[]>([]);
  const decisionesRef = useRef<Decision[]>([]);
  const resultadosAcumuladosRef = useRef<Decision[]>([]);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    rondaRef.current = ronda;
    batchRef.current = currentBatch;
    decisionesRef.current = decisiones;
  }, [ronda, currentBatch, decisiones]);

  useEffect(() => {
    if (fase !== 'jugando') return;

    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          finalizarRonda(true);
          return 0;
        }

        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current!);
  }, [ronda, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  const nuevaRonda = () => {
    const reals = [...WORDS_POOL.real]
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);

    const pseudos = [...WORDS_POOL.pseudo]
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);

    const batch: Word[] = [
      ...reals.map(w => ({
        id: Math.random().toString(),
        text: w,
        isReal: true,
      })),
      ...pseudos.map(w => ({
        id: Math.random().toString(),
        text: w,
        isReal: false,
      })),
    ].sort(() => Math.random() - 0.5);

    setCurrentBatch(batch);
    setDecisiones([]);
    setTiempo(TIME_PER_ROUND);
  };

  const empezarJuego = () => {
    setRonda(0);
    resultadosAcumuladosRef.current = [];
    startTimeRef.current = Date.now();

    setFase('jugando');
    nuevaRonda();
  };

  const handleWordClick = (word: Word) => {
    const alreadySelected = decisiones.find(d => d.id === word.id);

    // Deseleccionar
    if (alreadySelected) {
      setDecisiones(prev => prev.filter(d => d.id !== word.id));
      return;
    }

    // Seleccionar
    const nuevaDecision: Decision = {
      ...word,
      userAccepted: true,
      correct: word.isReal,
      responseTime: (TIME_PER_ROUND - tiempo) * 1000,
    };

    setDecisiones(prev => [...prev, nuevaDecision]);

    setFlashId({
      id: word.id,
      correct: word.isReal,
    });

    setTimeout(() => setFlashId(null), 400);
  };

  const finalizarRonda = (isTimeout = false) => {
    clearInterval(timerRef.current!);

    const batchActual = batchRef.current;
    const decsActuales = decisionesRef.current;
    const rondaActual = rondaRef.current;

    const noPulsadas: Decision[] = batchActual
      .filter(w => !decsActuales.find(d => d.id === w.id))
      .map(w => ({
        ...w,
        userAccepted: false,
        correct: !w.isReal,
        responseTime: 0,
      }));

    const fullRound = [...decsActuales, ...noPulsadas];

    resultadosAcumuladosRef.current = [
      ...resultadosAcumuladosRef.current,
      ...fullRound,
    ];

    if (rondaActual + 1 >= TOTAL_ROUNDS) {
      setFase('fin');

      setTimeout(() => {
        const todos = resultadosAcumuladosRef.current;

        const aciertos = todos.filter(r => r.correct).length;
        const errores = todos.length - aciertos;
        const totalTimeMs = Date.now() - startTimeRef.current;

        onGameComplete({
          numErrors: errores,
          duration: totalTimeMs,
          detail: [
            {
              gameType: 'knownwords' as const,
              totalAnswers: todos.length,
              correctAnswers: aciertos,
              accuracy: Math.round((aciertos / todos.length) * 100),
              detailedResults: todos.map(r => ({
                text: r.text,
                isReal: r.isReal,
                userAccepted: r.userAccepted,
                correct: r.correct,
                responseTime: r.responseTime,
              })),
            },
          ],
        });
      }, 100);
    } else {
      setRonda(r => r + 1);
      setTimeout(nuevaRonda, 500);
    }
  };

  const timerVariant =
    tiempo <= 5
      ? 'red'
      : tiempo <= 10
        ? 'yellow'
        : 'blue';

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">
            KnownWords
          </h2>

          <p className="text-text-body text-sm font-sans max-w-sm">
            Pulsa solo las palabras que{' '}
            <strong className="text-text-main">existen de verdad</strong> en español.
            Las palabras inventadas no las toques.
            Cuando hayas marcado las que conoces, pulsa continuar.
          </p>
        </div>

        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Total de Rondas
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {TOTAL_ROUNDS}
            </span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              {TIME_PER_ROUND}s
            </span>
          </Card>

          <Card className="items-center text-center min-w-36">
            <BookOpen className="w-7 h-7 text-brand-primary" />

            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Palabras
            </span>

            <span className="text-2xl font-bold text-brand-primary font-sans">
              8
            </span>
          </Card>
        </div>

        <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body max-w-sm text-center">
          <CheckCircle className="w-4 h-4 text-brand-primary shrink-0" />

          <span>
            Toca las palabras que conozcas. Si no sabes si existe, mejor no la marques.
          </span>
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

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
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
          label={`${decisiones.length} marcadas`}
          variant="green"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
      </div>

      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{
            width: `${(tiempo / TIME_PER_ROUND) * 100}%`,
          }}
        />
      </div>

      <div className="text-center px-4 py-2.5 rounded-lg bg-brand-surface border border-brand-primary/20 text-sm text-text-body font-sans">
        Pulsa las palabras que{' '}
        <strong className="text-brand-primary">existen de verdad</strong> en español
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {currentBatch.map(word => {
          const isSelected = decisiones.some(d => d.id === word.id);
          const isFlashing = flashId?.id === word.id;
          const flashCorrect = flashId?.correct;

          return (
            <button
              key={word.id}
              onClick={() => handleWordClick(word)}
              className={[
                'relative flex items-center justify-center min-h-16 px-3 py-4',
                'rounded-lg border-2 text-sm font-bold font-sans',
                'transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',

                isSelected
                  ? 'bg-brand-primary border-brand-primary text-white scale-[0.97] shadow-md'
                  : isFlashing && flashCorrect
                    ? 'bg-bg-card border-state-success ring-4 ring-state-success/30 text-text-main'
                    : isFlashing && !flashCorrect
                      ? 'bg-bg-card border-state-error ring-4 ring-state-error/30 text-text-main'
                      : 'bg-bg-card border-border-line text-text-main hover:border-brand-primary/50 hover:bg-brand-surface hover:shadow-sm hover:-translate-y-0.5',
              ].join(' ')}
            >
              {word.text}

              {isSelected && (
                <span className="absolute top-1.5 right-1.5 flex items-center justify-center w-4 h-4 rounded-full bg-white/25 text-white text-[10px] font-bold">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-border-line flex justify-center">
        <Button
          onClick={() => finalizarRonda(false)}
          icon={<ArrowRight className="w-4 h-4" />}
          iconPosition="right"
          className="min-w-48"
        >
          Confirmar y continuar
        </Button>
      </div>
    </div>
  );
};

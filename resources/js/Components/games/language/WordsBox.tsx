import React, { useState, useEffect, useRef } from 'react';

// ─── UI Components (inline, matching your existing ui/ folder) ───────────────

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Tag } from '../../ui/Tag';
import { Utensils, PawPrint, Palette, ArmchairIcon, Repeat, Target, Timer, CheckSquare, Folder, PartyPopper, Trophy } from 'lucide-react';
import { WordsBoxResult } from '../../../../schemas/gameSchemas';

// ─── Constants ───────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 10;
const TIME_PER_ROUND = 30;

const PALABRAS: Record<string, string[]> = {
  animales: ['perro', 'gato', 'león', 'tigre', 'oso', 'lobo', 'zorro', 'águila', 'mono', 'elefante'],
  colores:  ['rojo', 'azul', 'verde', 'amarillo', 'negro', 'blanco', 'rosa', 'morado', 'marrón', 'gris'],
  comida:   ['manzana', 'pan', 'queso', 'leche', 'patata', 'arroz', 'pasta', 'carne', 'hamburguesa', 'huevo'],
  objetos:  ['mesa', 'silla', 'libro', 'lápiz', 'papel', 'ordenador', 'teléfono', 'reloj', 'espejo', 'lámpara'],
};

// ─── Types ───────────────────────────────────────────────────────────────────

interface RoundResult {
  ronda: number;
  categoria: string;
  seleccionadas: string[];
  correctas: string[];
  correcto: boolean;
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
  detailedResults: RoundResult[];
}

interface WordsBoxProps {
onGameComplete: (result: WordsBoxResult) => void;
}

// ─── Category emoji map ───────────────────────────────────────────────────────

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  animales: <PawPrint className="w-5 h-5" />,
  colores:  <Palette className="w-5 h-5" />,
  comida:   <Utensils className="w-5 h-5" />,
  objetos:  <ArmchairIcon className="w-5 h-5" />,
};

// ─── Component ───────────────────────────────────────────────────────────────

export const WordsBox: React.FC<WordsBoxProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [ronda, setRonda] = useState(0);
  const [palabrasMostradas, setPalabrasMostradas] = useState<string[]>([]);
  const [categoriaActual, setCategoriaActual] = useState('');
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
  const [tiempo, setTiempo] = useState(TIME_PER_ROUND);
  const [resultados, setResultados] = useState<RoundResult[]>([]);

  const timerRef        = useRef<ReturnType<typeof setInterval> | null>(null);
  const rondaRef        = useRef(0);
  const palabrasRef     = useRef<string[]>([]);
  const categoriaRef    = useRef('');
  const seleccionadasRef= useRef<string[]>([]);
  const gameStartRef    = useRef<number>(0);

  useEffect(() => { rondaRef.current        = ronda;           }, [ronda]);
  useEffect(() => { palabrasRef.current     = palabrasMostradas; }, [palabrasMostradas]);
  useEffect(() => { categoriaRef.current    = categoriaActual; }, [categoriaActual]);
  useEffect(() => { seleccionadasRef.current= seleccionadas;   }, [seleccionadas]);

  useEffect(() => {
    if (fase !== 'jugando') return;

    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          guardarResultado(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current!);
  }, [ronda, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Helpers ──────────────────────────────────────────────────────────────

  const nuevaRonda = () => {
    const categorias = Object.keys(PALABRAS);
    const categoria  = categorias[Math.floor(Math.random() * categorias.length)];

    const correctas = [...PALABRAS[categoria]]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    const distractores: string[] = [];
    const otras = categorias.filter(c => c !== categoria);
    while (distractores.length < 3) {
      const cat    = otras[Math.floor(Math.random() * otras.length)];
      const p      = PALABRAS[cat][Math.floor(Math.random() * PALABRAS[cat].length)];
      if (!distractores.includes(p)) distractores.push(p);
    }

    const todas = [...correctas, ...distractores].sort(() => Math.random() - 0.5);

    setCategoriaActual(categoria);
    setPalabrasMostradas(todas);
    setSeleccionadas([]);
    setTiempo(TIME_PER_ROUND);
  };

  const empezarJuego = () => {
    setRonda(0);
    setResultados([]);
    gameStartRef.current = Date.now();
    setFase('jugando');
    nuevaRonda();
  };

  const togglePalabra = (palabra: string) => {
    setSeleccionadas(prev =>
      prev.includes(palabra) ? prev.filter(p => p !== palabra) : [...prev, palabra]
    );
  };

  const guardarResultado = (timeout = false) => {
    clearInterval(timerRef.current!);

    const rondaActual = rondaRef.current;
    const palabras    = palabrasRef.current;
    const categoria   = categoriaRef.current;
    const selecs      = seleccionadasRef.current;

    const correctas  = palabras.filter(p => PALABRAS[categoria]?.includes(p));
    const aciertos   = selecs.filter(p => correctas.includes(p)).length;
    const fallos     = selecs.filter(p => !correctas.includes(p)).length;
    const esCorrecta = aciertos === 3 && fallos === 0 && !timeout;

    const nuevoResultado: RoundResult = {
      ronda: rondaActual + 1,
      categoria,
      seleccionadas: selecs,
      correctas,
      correcto: esCorrecta,
      timeout,
    };

    setResultados(prev => {
      const nuevos = [...prev, nuevoResultado];

      if (rondaActual + 1 >= TOTAL_ROUNDS) {
        setFase('fin');
        setTimeout(() => {
          onGameComplete({
            numErrors: nuevos.filter(r => !r.correcto).length,
            duration: Date.now() - gameStartRef.current,
            detail: [
              {
                gameType: 'wordsbox',
                totalAnswers:        nuevos.length,
                correctAnswers:      nuevos.filter(r => r.correcto).length,
                accuracy:            Math.round((nuevos.filter(r => r.correcto).length / nuevos.length) * 100),
                averageResponseTime: 0,
                detailedResults: nuevos,
              }
            ],
          });
        }, 0);
      } else {
        setRonda(r => r + 1);
        setTimeout(nuevaRonda, 500);
      }

      return nuevos;
    });
  };

  // ── Timer colour ─────────────────────────────────────────────────────────

  const timerVariant = tiempo <= 5 ? 'red' : tiempo <= 15 ? 'yellow' : 'blue';

  // ── RENDER: Instrucciones ─────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">WordsBox</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            En cada ronda verás 6 palabras y una categoría.
            Tienes que encontrar las <strong className="text-text-main">3 palabras</strong> que
            pertenecen a esa categoría antes de que se acabe el tiempo.
            ¡Cuidado con las trampas!
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-40">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Total de rondas
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo por ronda
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIME_PER_ROUND}s</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <CheckSquare className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Palabras correctas
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">3</span>
          </Card>
        </div>

        {/* Category tags preview */}
        <div className="flex gap-2 flex-wrap justify-center">
          {Object.keys(PALABRAS).map(cat => (
  <div key={cat} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-surface text-brand-primary text-xs font-medium">
    {CATEGORY_ICONS[cat]}
    <span className="capitalize">{cat}</span>
  </div>
))}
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
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-1000 ease-linear"
          style={{ width: `${(tiempo / TIME_PER_ROUND) * 100}%` }}
        />
      </div>

      {/* Category display */}
      <Card className="w-full items-center justify-center py-4 gap-1">
        <span className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">
          Selecciona
        </span>
        <div className="flex items-center gap-2 text-brand-primary">
  {CATEGORY_ICONS[categoriaActual] ?? <Folder className="w-5 h-5" />}
  <span className="text-xl font-bold capitalize font-sans">
    {categoriaActual}
  </span>
</div>
      </Card>

      {/* Words grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {palabrasMostradas.map((palabra, i) => {
          const isSelected = seleccionadas.includes(palabra);
          return (
            <button
              key={i}
              onClick={() => togglePalabra(palabra)}
              className={[
                'relative flex items-center justify-center min-h-16 px-3 py-4',
                'rounded-lg border-2 text-sm font-semibold font-sans capitalize',
                'transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
                isSelected
                  ? 'bg-brand-primary border-brand-primary text-white shadow-md scale-[0.97]'
                  : 'bg-bg-card border-border-line text-text-main hover:border-brand-primary/50 hover:bg-brand-surface hover:shadow-sm',
              ].join(' ')}
            >
              {palabra}
              {isSelected && (
                <span className="absolute top-1.5 right-1.5 flex items-center justify-center w-4 h-4 rounded-full bg-white/25 text-white text-[10px] font-bold">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selection feedback */}
      {seleccionadas.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {seleccionadas.map(p => (
            <Tag
              key={p}
              label={p}
              theme="brand"
              onRemove={() => togglePalabra(p)}
            />
          ))}
        </div>
      )}

      {/* Submit */}
      <div className="pt-2 border-t border-border-line flex justify-center">
        <Button
          onClick={() => guardarResultado()}
          disabled={seleccionadas.length === 0}
          className="min-w-48"
        >
          {seleccionadas.length === 0
            ? 'Selecciona palabras'
            : `Enviar (${seleccionadas.length} seleccionada${seleccionadas.length > 1 ? 's' : ''})`}
        </Button>
      </div>
    </div>
  );
};

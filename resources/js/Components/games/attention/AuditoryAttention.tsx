import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Howl, Howler } from 'howler';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import {
  Volume2,
  Ear,
  Repeat,
  Target,
  Headphones,
  Clock,
  Loader2,
  Trophy,
} from 'lucide-react';

import { AuditoryAttentionResult } from '@/../schemas/gameSchemas';


// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 20;
const PALABRA_OBJETIVO = 'casa';

const PALABRAS_DISTRACTORAS = [
  'masa', 'tasa', 'pasa', 'basa', 'raza',
  'cama', 'cara', 'caja', 'cala', 'cana',
  'mesa', 'cosa', 'fosa', 'rosa', 'boca',
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface RoundResult {
  ronda: number;
  palabra: string;
  esObjetivo: boolean;
  respondio: boolean;
  tiempoReaccion: number | null;
  omision: boolean;
  comision: boolean;
  correcto: boolean;
  conRuido: boolean;
}

interface AuditoryAttentionProps {
  onGameComplete: (result: AuditoryAttentionResult) => void;
}

// ─── Helpers: Audio ───────────────────────────────────────────────────────────

function generarRuidoBlanco(duracionSeg: number): Promise<string> {
  return new Promise((resolve) => {
    const sampleRate = 22050;
    const numSamples = sampleRate * duracionSeg;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i++) {
      const sample = Math.floor((Math.random() * 2 - 1) * 0.15 * 32767);
      view.setInt16(44 + i * 2, sample, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

function hablarPalabra(palabra: string, rate = 0.9): Promise<void> {
  return new Promise((resolve) => {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(palabra);
    utt.lang = 'es-ES';
    utt.rate = rate;
    utt.pitch = 1;
    utt.volume = 1;
    utt.onend = () => resolve();
    utt.onerror = () => resolve();
    window.speechSynthesis.speak(utt);
  });
}

// ─── Secuencia de rondas ──────────────────────────────────────────────────────

interface Ronda {
  palabra: string;
  esObjetivo: boolean;
  conRuido: boolean;
}

function generarSecuencia(): Ronda[] {
  const secuencia: Ronda[] = [];
  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    const esObjetivo = Math.random() < 0.35;
    const conRuido = i >= 10;
    const palabra = esObjetivo
      ? PALABRA_OBJETIVO
      : PALABRAS_DISTRACTORAS[Math.floor(Math.random() * PALABRAS_DISTRACTORAS.length)];
    secuencia.push({ palabra, esObjetivo, conRuido });
  }
  return secuencia;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const AuditoryAttention: React.FC<AuditoryAttentionProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'cargando' | 'jugando' | 'fin'>('instrucciones');
  const [rondaActual, setRondaActual] = useState(0);
  const [esperandoInput, setEsperandoInput] = useState(false);
  const [ruidoActivo, setRuidoActivo] = useState(false);
  const [resultados, setResultados] = useState<RoundResult[]>([]);
  // 'escuchando' = mic pulsando, 'preparando' = entre rondas
  const [estadoEstimulo, setEstadoEstimulo] = useState<'preparando' | 'escuchando'>('preparando');

  const secuenciaRef = useRef<Ronda[]>([]);
  const rondaRef = useRef(0);
  const respondioRef = useRef(false);
  const esperandoInputRef = useRef(false); // espejo ref de esperandoInput — evita closures obsoletos
  const tiempoInicioRef = useRef(0);
  const resultadosRef = useRef<RoundResult[]>([]);
  const ruidoHowlRef = useRef<Howl | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const corriendo = useRef(false);
  const gameStartRef = useRef<number>(0);

  useEffect(() => { resultadosRef.current = resultados; }, [resultados]);

  // Setter envolvente que mantiene la ref sincronizada con el estado
  const setEsperandoInputSync = (val: boolean) => {
    esperandoInputRef.current = val;
    setEsperandoInput(val);
  };

  const limpiar = () => {
    corriendo.current = false;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    window.speechSynthesis.cancel();
    if (ruidoHowlRef.current) {
      ruidoHowlRef.current.stop();
      ruidoHowlRef.current.unload();
      ruidoHowlRef.current = null;
    }
  };

  useEffect(() => () => limpiar(), []);

  // ── Terminar juego ──────────────────────────────────────────────────────────

  const terminarJuego = useCallback((res: RoundResult[]) => {
    corriendo.current = false;
    limpiar();
    setFase('fin');
    setRuidoActivo(false);

    const correctos = res.filter(r => r.correcto).length;
    const omisiones = res.filter(r => r.omision).length;
    const comisiones = res.filter(r => r.comision).length;
    const erroresConRuido = res.filter(r => r.conRuido && !r.correcto).length;
    const erroresSinRuido = res.filter(r => !r.conRuido && !r.correcto).length;
    const patronRuido = erroresConRuido > erroresSinRuido + 2
      ? 'Peor rendimiento con ruido (posible dificultad atención auditiva en aula)'
      : 'Rendimiento estable con y sin ruido';

    const tiempos = res.filter(r => r.tiempoReaccion !== null).map(r => r.tiempoReaccion as number);
    const avgRT = tiempos.length > 0 ? Math.round(tiempos.reduce((a, b) => a + b, 0) / tiempos.length) : 0;

    setTimeout(() => {
      onGameComplete({
        numErrors: omisiones + comisiones,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType: 'auditoryattention',
            totalAnswers: res.length,
            correctAnswers: correctos,
            accuracy: Math.round((correctos / res.length) * 100),
            averageResponseTime: avgRT,
            omisiones,
            comisiones,
            erroresConRuido,
            erroresSinRuido,
            patronRuido,
            detailedResults: res,
          }
        ],
      });
    }, 0);
  }, [onGameComplete]);

  // ── Reproducir ronda ────────────────────────────────────────────────────────

  const reproducirRonda = useCallback(async (indice: number) => {
    if (!corriendo.current) return;
    if (indice >= TOTAL_ROUNDS) {
      terminarJuego(resultadosRef.current);
      return;
    }

    const ronda = secuenciaRef.current[indice];
    rondaRef.current = indice;
    respondioRef.current = false;
    setRondaActual(indice);
    setEstadoEstimulo('preparando');

    // Gestionar ruido de fondo
    if (ronda.conRuido && ruidoHowlRef.current) {
      if (!ruidoHowlRef.current.playing()) ruidoHowlRef.current.play();
      setRuidoActivo(true);
    } else if (!ronda.conRuido && ruidoHowlRef.current?.playing()) {
      ruidoHowlRef.current.stop();
      setRuidoActivo(false);
    }

    await new Promise(r => setTimeout(r, 400));
    if (!corriendo.current) return;

    const dificultad = Math.floor(indice / 5);
    const rate = 0.9 + dificultad * 0.08;

    tiempoInicioRef.current = 0; // se setea al terminar de hablar
    setEsperandoInputSync(true);
    setEstadoEstimulo('escuchando');

    await hablarPalabra(ronda.palabra, rate);
    if (!corriendo.current) return;

    // Empezar a medir RT justo cuando termina de hablar
    tiempoInicioRef.current = Date.now();

    // Ventana de respuesta: 1500 ms — sin feedback visual al expirar
    const ventanaRespuesta = 1500;
    timeoutRef.current = setTimeout(() => {
      if (!corriendo.current) return;
      setEsperandoInputSync(false);
      setEstadoEstimulo('preparando');

      if (!respondioRef.current) {
        const omision = ronda.esObjetivo;
        const nuevoRes: RoundResult = {
          ronda: indice + 1,
          palabra: ronda.palabra,
          esObjetivo: ronda.esObjetivo,
          respondio: false,
          tiempoReaccion: null,
          omision,
          comision: false,
          correcto: !ronda.esObjetivo,
          conRuido: ronda.conRuido,
        };
        setResultados(prev => {
          const nuevos = [...prev, nuevoRes];
          resultadosRef.current = nuevos;
          return nuevos;
        });
      }

      // Pausa breve entre rondas sin mostrar resultado
      timeoutRef.current = setTimeout(() => {
        reproducirRonda(indice + 1);
      }, 400);
    }, ventanaRespuesta);
  }, [terminarJuego]);

  // ── Responder ───────────────────────────────────────────────────────────────

  const handleResponder = useCallback(() => {
    // Usar la ref en lugar del estado para evitar closures obsoletos
    if (!esperandoInputRef.current || respondioRef.current) return;

    respondioRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const rt = Date.now() - tiempoInicioRef.current;
    const ronda = secuenciaRef.current[rondaRef.current];
    const correcto = ronda.esObjetivo;

    setEsperandoInputSync(false);
    setEstadoEstimulo('preparando');

    const nuevoRes: RoundResult = {
      ronda: rondaRef.current + 1,
      palabra: ronda.palabra,
      esObjetivo: ronda.esObjetivo,
      respondio: true,
      tiempoReaccion: correcto ? rt : null,
      omision: false,
      comision: !correcto,
      correcto,
      conRuido: ronda.conRuido,
    };

    setResultados(prev => {
      const nuevos = [...prev, nuevoRes];
      resultadosRef.current = nuevos;
      return nuevos;
    });

    // Pausa breve entre rondas sin mostrar resultado
    timeoutRef.current = setTimeout(() => {
      reproducirRonda(rondaRef.current + 1);
    }, 400);
  }, [reproducirRonda]);

  // Tecla espacio
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && fase === 'jugando') {
        e.preventDefault();
        handleResponder();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [fase, handleResponder]);

  // ── Empezar ─────────────────────────────────────────────────────────────────

  const empezarJuego = async () => {
    setFase('cargando');
    secuenciaRef.current = generarSecuencia();
    resultadosRef.current = [];
    setResultados([]);
    gameStartRef.current = Date.now();

    const ruidoDataUrl = await generarRuidoBlanco(3);
    ruidoHowlRef.current = new Howl({
      src: [ruidoDataUrl],
      loop: true,
      volume: 0.18,
      format: ['wav'],
    });

    corriendo.current = true;
    setFase('jugando');

    timeoutRef.current = setTimeout(() => {
      reproducirRonda(0);
    }, 800);
  };

  // ── Stats en tiempo real ────────────────────────────────────────────────────
  const aciertos = resultados.filter(r => r.correcto).length;
  const omisiones = resultados.filter(r => r.omision).length;
  const comisiones = resultados.filter(r => r.comision).length;

  // ── RENDER: Instrucciones ───────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Atención Selectiva Auditiva</h2>
          <p className="text-text-body text-sm font-sans">
            Escucharás palabras una a una. Pulsa el botón (o la barra espaciadora){' '}
            <strong>solo</strong> cuando escuches la palabra{' '}
            <span className="font-bold text-brand-primary">"{PALABRA_OBJETIVO}"</span>.
            Si escuchas otra palabra, no hagas nada y espera.
          </p>
        </div>

        {/* Palabra objetivo */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs text-text-muted uppercase tracking-widest font-sans font-medium">
            Palabra a escuchar
          </span>
          <div className="px-8 py-4 bg-brand-surface rounded-2xl border-2 border-brand-primary/30">
            <span className="text-3xl font-bold text-brand-primary font-sans capitalize">
              {PALABRA_OBJETIVO}
            </span>
          </div>
          <span className="text-sm text-brand-primary font-sans font-semibold">
            ¿Escuchas "{PALABRA_OBJETIVO}"? → ¡Pulsa!
          </span>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Palabras</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Volume2 className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Con ruido</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">2ª mitad</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Dificultad</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">Progresiva</span>
          </Card>
        </div>

        <p className="text-xs text-text-muted font-sans text-center max-w-xs">
          Asegúrate de que el volumen de tu dispositivo está activado antes de empezar.
        </p>

        <Button onClick={empezarJuego} className="px-8 h-11 text-base" icon={<Volume2 className="w-4 h-4" />}>
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Cargando ────────────────────────────────────────────────────────

  if (fase === 'cargando') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
        <p className="text-text-muted text-sm font-sans">Preparando audio…</p>
      </div>
    );
  }

  // ── RENDER: Fin ─────────────────────────────────────────────────────────────

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <Trophy className="w-14 h-14 text-brand-primary" />
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Jugando ─────────────────────────────────────────────────────────

  const progreso = (rondaActual / TOTAL_ROUNDS) * 100;

  return (
    <div className="flex flex-col gap-4 p-4 select-none">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Palabra ${rondaActual + 1} / ${TOTAL_ROUNDS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex gap-2 items-center">
          {ruidoActivo ? (
            <Badge label="Ruido activo" variant="yellow" withDot className="h-7 px-3 text-sm" />
          ) : (
            <Badge label="Sin ruido" variant="gray" withDot={false} className="h-7 px-3 text-sm" />
          )}
          <Badge
            label={`${aciertos} correctas`}
            variant="green"
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
        </div>
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-linear"
          style={{ width: `${progreso}%` }}
        />
      </div>

      {/* Stimulus area — sin feedback de correcto/incorrecto */}
      <Card
        className="w-full items-center justify-center cursor-pointer active:scale-[0.98] transition-transform"
        onClick={handleResponder}
      >
        <div
          className="flex flex-col items-center justify-center gap-4 py-10 w-full"
          style={{ minHeight: 200 }}
        >
          {/* Icono de estado — solo muestra si estás escuchando o esperando */}
          <div
            className={[
              'transition-all duration-200',
              esperandoInput ? 'scale-110 opacity-100' : 'scale-90 opacity-40',
            ].join(' ')}
          >
            {estadoEstimulo === 'escuchando' ? (
              <Headphones className="w-20 h-20 text-brand-primary" />
            ) : (
              <Clock className="w-20 h-20 text-text-muted" />
            )}
          </div>

          {/* Texto de estado */}
          <span className="text-sm font-semibold font-sans text-text-muted">
            {esperandoInput ? 'Escucha atentamente…' : 'Preparando…'}
          </span>

          {/* Indicador de ruido */}
          {ruidoActivo && (
            <div className="flex items-center gap-1.5 text-state-warning text-xs font-sans font-medium">
              <Volume2 className="w-3.5 h-3.5 animate-pulse" />
              <span>Hay ruido de fondo</span>
            </div>
          )}
        </div>
      </Card>

      {/* Hint */}
      <p className="text-center text-xs text-text-muted font-sans">
        Pulsa el botón <strong>solo si escuchas "{PALABRA_OBJETIVO}"</strong> · También puedes usar la barra espaciadora
      </p>

      {/* Big respond button */}
      <div className="pt-1 flex justify-center">
        <Button
          onClick={handleResponder}
          disabled={!esperandoInput}
          className="min-w-48 h-14 text-base"
          icon={<Ear className="w-5 h-5" />}
        >
          ¡Es "{PALABRA_OBJETIVO}"!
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
        <span className="text-xs text-text-muted font-sans">
          Ronda: <span className="font-semibold text-brand-primary">{rondaActual + 1}/{TOTAL_ROUNDS}</span>
        </span>
      </div>

    </div>
  );
};

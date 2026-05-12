import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Music, Repeat, ArrowLeftRight } from 'lucide-react';
import { MelodicSequenceResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 12;

// Notas del piano con nombre, frecuencia y color visual
const NOTAS = [
  { id: 'C4',  nombre: 'Do',  freq: 'C4',  color: '#ef4444', textColor: '#fff' },
  { id: 'D4',  nombre: 'Re',  freq: 'D4',  color: '#f97316', textColor: '#fff' },
  { id: 'E4',  nombre: 'Mi',  freq: 'E4',  color: '#eab308', textColor: '#1f2937' },
  { id: 'F4',  nombre: 'Fa',  freq: 'F4',  color: '#22c55e', textColor: '#fff' },
  { id: 'G4',  nombre: 'Sol', freq: 'G4',  color: '#3b82f6', textColor: '#fff' },
  { id: 'A4',  nombre: 'La',  freq: 'A4',  color: '#8b5cf6', textColor: '#fff' },
  { id: 'B4',  nombre: 'Si',  freq: 'B4',  color: '#ec4899', textColor: '#fff' },
];

// Configuración de rondas: longitud secuencia, modo, apoyo visual
interface RondaConfig {
  longitud: number;
  inverso: boolean;
  apoyoVisual: boolean;
}

function getRondaConfig(ronda: number): RondaConfig {
  if (ronda < 4)  return { longitud: 3, inverso: false, apoyoVisual: true };
  if (ronda < 7)  return { longitud: 4, inverso: false, apoyoVisual: true };
  if (ronda < 9)  return { longitud: 4, inverso: true,  apoyoVisual: true };
  if (ronda < 11) return { longitud: 5, inverso: true,  apoyoVisual: false };
  return                 { longitud: 6, inverso: true,  apoyoVisual: false };
}

function generarSecuencia(longitud: number): string[] {
  const seq: string[] = [];
  for (let i = 0; i < longitud; i++) {
    seq.push(NOTAS[Math.floor(Math.random() * NOTAS.length)].id);
  }
  return seq;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface RoundResult {
  ronda: number;
  longitud: number;
  inverso: boolean;
  apoyoVisual: boolean;
  secuenciaOriginal: string[];
  secuenciaEsperada: string[];  // original o invertida
  respuestaAlumno: string[];
  notasCorrectas: number;
  erroresOrden: number;
  correcto: boolean;
  tiempoRespuesta: number;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    mediaNotasCorrectas: number;
    directoAciertos: number;
    inversoAciertos: number;
    diferenciaDirectoInverso: number; // diferencia porcentual directo-inverso × 100
  };
  detailedResults: RoundResult[];
}

interface MelodicSequenceProps {
  onGameComplete: (result: MelodicSequenceResult) => void;
}

// ─── Tone.js helpers ──────────────────────────────────────────────────────────

let synth: Tone.Synth | null = null;

function getSynth(): Tone.Synth {
  if (!synth) {
    synth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 0.5 },
    }).toDestination();
  }
  return synth;
}

async function playNote(freq: string, duration = '8n') {
  await Tone.start();
  const s = getSynth();
  s.triggerAttackRelease(freq, duration);
}

async function playSequence(
  noteIds: string[],
  onNoteStart?: (id: string, index: number) => void,
  onNoteEnd?: () => void
): Promise<void> {
  await Tone.start();
  const noteDurationMs = 500;
  const gapMs = 150;

  for (let i = 0; i < noteIds.length; i++) {
    const nota = NOTAS.find(n => n.id === noteIds[i])!;
    onNoteStart?.(noteIds[i], i);
    await playNote(nota.freq, '4n');
    await new Promise(r => setTimeout(r, noteDurationMs));
    await new Promise(r => setTimeout(r, gapMs));
  }
  onNoteEnd?.();
}

// ─── Component ───────────────────────────────────────────────────────────────

export const MelodicSequence: React.FC<MelodicSequenceProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'reproduciendo' | 'esperando' | 'feedback' | 'fin'>('instrucciones');
  const [ronda, setRonda] = useState(0);
  const [config, setConfig] = useState<RondaConfig>(getRondaConfig(0));
  const [secuencia, setSecuencia] = useState<string[]>([]);
  const [secuenciaEsperada, setSecuenciaEsperada] = useState<string[]>([]);
  const [respuesta, setRespuesta] = useState<string[]>([]);
  const [notaActiva, setNotaActiva] = useState<string | null>(null); // durante reproducción
  const [notaPulsada, setNotaPulsada] = useState<string | null>(null); // feedback táctil
  const [resultados, setResultados] = useState<RoundResult[]>([]);
  const [feedbackTexto, setFeedbackTexto] = useState('');
  const [feedbackTipo, setFeedbackTipo] = useState<'correcto' | 'parcial' | 'error'>('correcto');
  const [tiempoInicio, setTiempoInicio] = useState(0);

  const resultadosRef = useRef<RoundResult[]>([]);
  const gameStartRef  = useRef<number>(0);
  useEffect(() => { resultadosRef.current = resultados; }, [resultados]);

  // ── Terminar ──────────────────────────────────────────────────────────────

  const terminarJuego = useCallback((res: RoundResult[]) => {
    setFase('fin');
    const correctos = res.filter(r => r.correcto).length;
    const directos = res.filter(r => !r.inverso);
    const inversos = res.filter(r => r.inverso);
    const directoAciertos = directos.filter(r => r.correcto).length;
    const inversoAciertos = inversos.filter(r => r.correcto).length;

    const totalNotas = res.reduce((a, r) => a + r.notasCorrectas, 0);
    const mediaNotasCorrectas = res.length > 0 ? Math.round((totalNotas / res.reduce((a, r) => a + r.longitud, 0)) * 100) : 0;

    const tiempos = res.map(r => r.tiempoRespuesta).filter(t => t > 0);
    const avgRT = tiempos.length > 0 ? Math.round(tiempos.reduce((a, b) => a + b, 0) / tiempos.length) : 0;

    const pctDirecto = directos.length > 0 ? directoAciertos / directos.length : 0;
    const pctInverso = inversos.length > 0 ? inversoAciertos / inversos.length : 0;
    const diferencia = pctDirecto - pctInverso;
    const diferenciaDirectoInverso = Math.round((pctDirecto - pctInverso) * 100); // positivo = mejor en directo

    setTimeout(() => {
      onGameComplete({
        numErrors: res.length - correctos,
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType: 'melodicsequence',
            totalAnswers: res.length,
            correctAnswers: correctos,
            accuracy: Math.round((correctos / res.length) * 100),
            averageResponseTime: avgRT,
            mediaNotasCorrectas,
            directoAciertos,
            inversoAciertos,
            diferenciaDirectoInverso,
            detailedResults: res,
          }
        ],
      });
    }, 0);
  }, [onGameComplete]);

  // ── Iniciar ronda ─────────────────────────────────────────────────────────

  const iniciarRonda = useCallback(async (numRonda: number) => {
    const cfg = getRondaConfig(numRonda);
    const seq = generarSecuencia(cfg.longitud);
    const esperada = cfg.inverso ? [...seq].reverse() : seq;

    setRonda(numRonda);
    setConfig(cfg);
    setSecuencia(seq);
    setSecuenciaEsperada(esperada);
    setRespuesta([]);
    setNotaActiva(null);
    setFase('reproduciendo');

    // Pequeña pausa antes de reproducir
    await new Promise(r => setTimeout(r, 600));

    await playSequence(
      seq,
      (id) => setNotaActiva(id),
      () => setNotaActiva(null)
    );

    setTiempoInicio(Date.now());
    setFase('esperando');
  }, []);

  const empezarJuego = async () => {
    await Tone.start();
    setResultados([]);
    resultadosRef.current = [];
    gameStartRef.current = Date.now();
    iniciarRonda(0);
  };

  // ── Pulsar nota ───────────────────────────────────────────────────────────

  const handleNota = async (notaId: string) => {
    if (fase !== 'esperando') return;

    // Feedback táctil + sonido
    setNotaPulsada(notaId);
    const nota = NOTAS.find(n => n.id === notaId)!;
    await playNote(nota.freq, '8n');
    setTimeout(() => setNotaPulsada(null), 200);

    const nuevaRespuesta = [...respuesta, notaId];
    setRespuesta(nuevaRespuesta);

    // Si ya completó la longitud esperada → evaluar
    if (nuevaRespuesta.length >= secuenciaEsperada.length) {
      const tiempoResp = Date.now() - tiempoInicio;
      evaluarRespuesta(nuevaRespuesta, tiempoResp);
    }
  };

  // ── Evaluar ───────────────────────────────────────────────────────────────

  const evaluarRespuesta = useCallback((resp: string[], tiempoResp: number) => {
    setFase('feedback');

    let notasCorrectas = 0;
    let erroresOrden = 0;
    for (let i = 0; i < secuenciaEsperada.length; i++) {
      if (resp[i] === secuenciaEsperada[i]) {
        notasCorrectas++;
      } else {
        // ¿está en otro lugar?
        if (secuenciaEsperada.includes(resp[i])) erroresOrden++;
      }
    }
    const correcto = notasCorrectas === secuenciaEsperada.length;
    const parcial = !correcto && notasCorrectas > 0;

    if (correcto) {
      setFeedbackTexto('¡Perfecto! Secuencia correcta');
      setFeedbackTipo('correcto');
    } else if (parcial) {
      setFeedbackTexto(`${notasCorrectas} de ${secuenciaEsperada.length} notas correctas`);
      setFeedbackTipo('parcial');
    } else {
      setFeedbackTexto('Secuencia incorrecta');
      setFeedbackTipo('error');
    }

    const nuevoResultado: RoundResult = {
      ronda: ronda + 1,
      longitud: config.longitud,
      inverso: config.inverso,
      apoyoVisual: config.apoyoVisual,
      secuenciaOriginal: secuencia,
      secuenciaEsperada,
      respuestaAlumno: resp,
      notasCorrectas,
      erroresOrden,
      correcto,
      tiempoRespuesta: tiempoResp,
    };

    setResultados(prev => {
      const nuevos = [...prev, nuevoResultado];
      resultadosRef.current = nuevos;

      setTimeout(() => {
        if (ronda + 1 >= TOTAL_ROUNDS) {
          terminarJuego(nuevos);
        } else {
          iniciarRonda(ronda + 1);
        }
      }, 1400);

      return nuevos;
    });
  }, [secuencia, secuenciaEsperada, config, ronda, iniciarRonda, terminarJuego]);

  // ── RENDER: Instrucciones ─────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Secuencia Melódica</h2>
          <p className="text-text-body text-sm font-sans">
            Escucha la secuencia de notas y repítela pulsando las teclas en el mismo orden.
            En niveles avanzados tendrás que repetirla al revés.
          </p>
        </div>

        {/* Preview del teclado */}
        <div className="flex gap-2 flex-wrap justify-center">
          {NOTAS.map(n => (
            <div
              key={n.id}
              className="flex flex-col items-center justify-center w-12 h-16 rounded-lg shadow-md text-xs font-bold font-sans"
              style={{ backgroundColor: n.color, color: n.textColor }}
            >
              <span className="text-base">{n.nombre}</span>
            </div>
          ))}
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Music className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Notas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">3 → 6</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <ArrowLeftRight className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Modo inverso</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">Nivel 3+</span>
          </Card>
        </div>

        <Button onClick={empezarJuego} className="px-8 h-11 text-base" icon={<Music className="w-4 h-4" />}>
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ── RENDER: Fin ───────────────────────────────────────────────────────────

  if (fase === 'fin') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
        <span className="text-5xl">🎵</span>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Jugando ───────────────────────────────────────────────────────

  const progreso = (ronda / TOTAL_ROUNDS) * 100;
  const aciertos = resultados.filter(r => r.correcto).length;
  const reproduciendo = fase === 'reproduciendo';

  return (
    <div className="flex flex-col gap-4 p-4 select-none">

      {/* Header */}
      <div className="flex justify-between items-center">
        <Badge
          label={`Ronda ${ronda + 1} / ${TOTAL_ROUNDS}`}
          variant="blue"
          withDot={false}
          className="h-7 px-3 text-sm font-semibold"
        />
        <div className="flex gap-2 items-center">
          {config.inverso && (
            <Badge label="Modo inverso" variant="yellow" withDot className="h-7 px-3 text-sm" />
          )}

          <Badge
            label={`✓ ${aciertos}`}
            variant="green"
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
        </div>
      </div>

      {/* Progress strip */}
      <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300"
          style={{ width: `${progreso}%` }}
        />
      </div>

      {/* Info de la ronda */}
      <Card className="w-full items-center justify-center py-3 gap-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-text-muted text-xs font-sans">
            <Music className="w-3.5 h-3.5" />
            <span>{config.longitud} notas</span>
          </div>
          <div className="w-px h-4 bg-border-line" />
          <div className="flex items-center gap-1 text-xs font-sans">
            <ArrowLeftRight className={`w-3.5 h-3.5 ${config.inverso ? 'text-state-warning' : 'text-text-muted'}`} />
            <span className={config.inverso ? 'text-state-warning font-semibold' : 'text-text-muted'}>
              {config.inverso ? 'Repite al revés' : 'Repite en orden'}
            </span>
          </div>
        </div>
      </Card>

      {/* Indicador de estado */}
      <div className="text-center">
        {reproduciendo && (
          <p className="text-sm text-brand-primary font-semibold font-sans animate-pulse">
            🎵 Escucha la secuencia…
          </p>
        )}
        {fase === 'esperando' && (
          <p className="text-sm text-text-body font-sans">
            {config.inverso
              ? '¡Ahora pulsa las notas en orden INVERSO!'
              : 'Ahora repite la secuencia pulsando las notas'}
          </p>
        )}
        {fase === 'feedback' && (
          <p className={[
            'text-sm font-bold font-sans',
            feedbackTipo === 'correcto' ? 'text-state-success' : '',
            feedbackTipo === 'parcial'  ? 'text-state-warning' : '',
            feedbackTipo === 'error'    ? 'text-state-error'   : '',
          ].join(' ')}>
            {feedbackTexto}
          </p>
        )}
      </div>

      {/* Huecos de secuencia — siempre visibles, comportamiento según fase */}
      <div className="flex justify-center gap-2 min-h-10">
        {Array.from({ length: config.longitud }).map((_, i) => {
          // ── Durante reproducción: solo destella la nota activa en su posición ──
          if (reproduciendo) {
            const seqAMostrar = config.inverso ? [...secuencia].reverse() : secuencia;
            const notaId = seqAMostrar[i];
            const esActiva = notaId === notaActiva;
            const nota = NOTAS.find(n => n.id === notaId)!;
            return (
              <div
                key={i}
                className={[
                  'w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold font-sans transition-all duration-100',
                  esActiva
                    ? 'scale-125 shadow-lg'
                    : 'bg-border-line text-text-muted opacity-40',
                ].join(' ')}
                style={esActiva ? { backgroundColor: nota.color, color: nota.textColor } : {}}
              >
                {esActiva ? nota.nombre : i + 1}
              </div>
            );
          }

          // ── Esperando respuesta: huecos vacíos que se van rellenando ──
          if (fase === 'esperando') {
            const notaId = respuesta[i];
            const nota = notaId ? NOTAS.find(n => n.id === notaId) : null;
            return (
              <div
                key={i}
                className={[
                  'w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold font-sans border-2 transition-all duration-150',
                  nota
                    ? 'border-transparent scale-105'
                    : 'border-dashed border-border-line bg-bg-card text-text-muted',
                ].join(' ')}
                style={nota ? { backgroundColor: nota.color, color: nota.textColor } : {}}
              >
                {nota ? nota.nombre : i + 1}
              </div>
            );
          }

          // ── Feedback: muestra lo que puso el alumno + corrección si falló ──
          if (fase === 'feedback') {
            const puesta = respuesta[i];
            const correcta = secuenciaEsperada[i];
            const bien = puesta === correcta;
            const notaPuesta = puesta ? NOTAS.find(n => n.id === puesta) : null;
            const notaCorrecta = NOTAS.find(n => n.id === correcta)!;
            return (
              <div key={i} className="flex flex-col items-center gap-0.5">
                {/* Lo que puso */}
                <div
                  className={[
                    'w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold font-sans transition-all duration-150',
                    bien ? 'ring-2 ring-state-success' : 'ring-2 ring-state-error opacity-60',
                  ].join(' ')}
                  style={notaPuesta
                    ? { backgroundColor: notaPuesta.color, color: notaPuesta.textColor }
                    : { backgroundColor: '#e5e7eb', color: '#9ca3af' }}
                >
                  {notaPuesta ? notaPuesta.nombre : '?'}
                </div>
                {/* Si falló, muestra la correcta debajo */}
                {!bien && (
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold font-sans opacity-80"
                    style={{ backgroundColor: notaCorrecta.color, color: notaCorrecta.textColor }}
                  >
                    {notaCorrecta.nombre}
                  </div>
                )}
              </div>
            );
          }

          // fallback
          return (
            <div key={i} className="w-9 h-9 rounded-lg bg-border-line opacity-30" />
          );
        })}
      </div>

      {/* Teclado de notas */}
      <div className="grid grid-cols-7 gap-2 pt-2">
        {NOTAS.map(nota => {
          const esPulsada = notaPulsada === nota.id;
          const esActivaPlayback = notaActiva === nota.id;
          const deshabilitada = fase !== 'esperando';

          return (
            <button
              key={nota.id}
              onClick={() => handleNota(nota.id)}
              disabled={deshabilitada}
              className={[
                'flex flex-col items-center justify-center rounded-xl',
                'min-h-20 font-bold font-sans text-sm',
                'transition-all duration-100',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
                'disabled:cursor-not-allowed',
                esPulsada || esActivaPlayback
                  ? 'scale-90 shadow-inner brightness-75'
                  : deshabilitada
                    ? 'opacity-40 scale-95'
                    : 'hover:scale-105 hover:shadow-lg active:scale-90 shadow-md',
              ].join(' ')}
              style={{ backgroundColor: nota.color, color: nota.textColor }}
            >
              <span className="text-lg">{nota.nombre}</span>
              <span className="text-[10px] opacity-70">{nota.id}</span>
            </button>
          );
        })}
      </div>

      {/* Stats live */}
      <div className="flex justify-center gap-4 pt-1 border-t border-border-line">
        <span className="text-xs text-text-muted font-sans">
          Directas: <span className="font-semibold text-state-success">
            {resultados.filter(r => !r.inverso && r.correcto).length}/{resultados.filter(r => !r.inverso).length}
          </span>
        </span>
        <span className="text-xs text-text-muted font-sans">
          Inversas: <span className="font-semibold text-state-warning">
            {resultados.filter(r => r.inverso && r.correcto).length}/{resultados.filter(r => r.inverso).length}
          </span>
        </span>
      </div>

    </div>
  );
};

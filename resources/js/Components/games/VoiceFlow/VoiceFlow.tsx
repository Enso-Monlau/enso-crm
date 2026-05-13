import React, { useState, useEffect, useRef, useCallback } from 'react';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Tag } from '../../ui/Tag';
import {
  Mic, MicOff, Globe, Timer, Repeat, Target,
  CheckSquare, AlertCircle, Languages, Zap, Volume2
} from 'lucide-react';

// ─── Constants ────────────────────────────────────────────────────────────────

const TOTAL_ROUNDS   = 5;
const TIME_PER_ROUND = 60; // seconds
const SILENCE_THRESHOLD_MS = 4000; // 4 s without speech = "bloqueo"

// ─── Tipos de consigna ────────────────────────────────────────────────────────

type ConsignaType = 'letra' | 'categoria' | 'idioma-cambio';
type Idioma       = 'es' | 'ca' | 'en';

interface Consigna {
  tipo:      ConsignaType;
  idioma:    Idioma;
  letra?:    string;       // para tipo 'letra'
  categoria?: string;      // para tipo 'categoria'
  etiqueta:  string;       // texto visible
}

// ─── Palabras de referencia por categoría e idioma ───────────────────────────

const REFERENCIA: Record<string, Record<Idioma, string[]>> = {
  animales: {
    es: ['perro','gato','león','tigre','oso','lobo','zorro','águila','mono','elefante','caballo','ballena','delfín','pájaro','serpiente'],
    ca: ['gos','gat','lleó','tigre','ós','llop','guineu','àguila','mico','elefant','cavall','balena','dofí','ocell','serp'],
    en: ['dog','cat','lion','tiger','bear','wolf','fox','eagle','monkey','elephant','horse','whale','dolphin','bird','snake'],
  },
  colores: {
    es: ['rojo','azul','verde','amarillo','negro','blanco','rosa','morado','naranja','marrón'],
    ca: ['vermell','blau','verd','groc','negre','blanc','rosa','morat','taronja','marró'],
    en: ['red','blue','green','yellow','black','white','pink','purple','orange','brown'],
  },
  objetos: {
    es: ['mesa','silla','libro','lápiz','papel','ordenador','teléfono','reloj','espejo','lámpara','ventana','puerta','coche','botella'],
    ca: ['taula','cadira','llibre','llapis','paper','ordinador','telèfon','rellotge','mirall','llàntia','finestra','porta','cotxe','ampolla'],
    en: ['table','chair','book','pencil','paper','computer','phone','clock','mirror','lamp','window','door','car','bottle'],
  },
  acciones: {
    es: ['correr','saltar','comer','dormir','hablar','leer','escribir','pensar','reír','llorar'],
    ca: ['córrer','saltar','menjar','dormir','parlar','llegir','escriure','pensar','riure','plorar'],
    en: ['run','jump','eat','sleep','speak','read','write','think','laugh','cry'],
  },
};

// Letras comunes con buena densidad léxica
const LETRAS: Record<Idioma, string[]> = {
  es: ['A','B','C','M','P','S','T'],
  ca: ['A','C','M','P','S','T'],
  en: ['A','B','C','M','P','S','T'],
};

// ─── Generador de consignas ───────────────────────────────────────────────────

function generarConsignas(): Consigna[] {
  const idiomas: Idioma[] = ['es','ca','en'];
  const categorias = Object.keys(REFERENCIA);
  const resultado: Consigna[] = [];

  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    const idioma: Idioma = idiomas[i % idiomas.length];
    const tipo: ConsignaType = i === TOTAL_ROUNDS - 1
      ? 'idioma-cambio'
      : i % 2 === 0 ? 'categoria' : 'letra';

    if (tipo === 'letra') {
      const letrasDisponibles = LETRAS[idioma];
      const letra = letrasDisponibles[Math.floor(Math.random() * letrasDisponibles.length)];
      const etiquetaIdioma = { es: 'castellano', ca: 'catalán', en: 'inglés' }[idioma];
      resultado.push({
        tipo, idioma, letra,
        etiqueta: `Di palabras que empiecen por "${letra}" en ${etiquetaIdioma}`,
      });
    } else if (tipo === 'categoria') {
      const cat = categorias[Math.floor(Math.random() * categorias.length)];
      const etiquetaIdioma = { es: 'castellano', ca: 'catalán', en: 'inglés' }[idioma];
      resultado.push({
        tipo, idioma, categoria: cat,
        etiqueta: `Di palabras de "${cat}" en ${etiquetaIdioma}`,
      });
    } else {
      resultado.push({
        tipo, idioma: 'es',
        etiqueta: 'Di palabras de animales cambiando de idioma cuando quieras',
        categoria: 'animales',
      });
    }
  }
  return resultado;
}

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface PalabraRegistrada {
  texto:       string;
  idioma:      Idioma | 'desconocido';
  timestamp:   number;          // ms desde inicio de la ronda
  esRepetida:  boolean;
  esValida:    boolean;         // cumple la consigna
  latencia:    number;          // ms desde la palabra anterior (0 = primera)
}

interface RoundResult {
  ronda:             number;
  consigna:          Consigna;
  palabras:          PalabraRegistrada[];
  totalPalabras:     number;
  palabrasUnicas:    number;
  palabrasRepetidas: number;
  palabrasValidas:   number;
  velocidadMedia:    number;    // palabras/min
  latenciaMedia:     number;    // ms
  bloqueos:          number;    // silencios > umbral
  cambiosIdioma:     number;
  timeout:           boolean;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers:        number;
    correctAnswers:      number;
    accuracy:            number;
    averageResponseTime: number;
  };
  detailedResults: RoundResult[];
  voiceMetrics: {
    totalWords:          number;
    uniqueWords:         number;
    repeatedWords:       number;
    validWords:          number;
    avgWordsPerMinute:   number;
    avgLatencyMs:        number;
    totalBloqueos:       number;
    totalCambiosIdioma:  number;
    wordsByLanguage:     Record<string, number>;
  };
}

interface VoiceFlowProps {
  onGameComplete: (result: GameSummary) => void;
}

// ─── Utilidades ───────────────────────────────────────────────────────────────

function detectarIdioma(palabra: string): Idioma | 'desconocido' {
  const p = palabra.toLowerCase().trim();
  for (const [cat, langs] of Object.entries(REFERENCIA)) {
    for (const [lang, words] of Object.entries(langs) as [Idioma, string[]][]) {
      if (words.includes(p)) return lang;
    }
  }
  // Heurística ligera por caracteres
  if (/[àèéíïòóúüç·l·l]/i.test(p)) return 'ca';
  if (/[áéíóúüñ]/i.test(p)) return 'es';
  return 'desconocido';
}

function validarPalabra(palabra: string, consigna: Consigna): boolean {
  const p = palabra.toLowerCase().trim();
  if (consigna.tipo === 'letra' && consigna.letra) {
    return p.startsWith(consigna.letra.toLowerCase());
  }
  if (consigna.tipo === 'categoria' && consigna.categoria) {
    const palabrasRef = REFERENCIA[consigna.categoria]?.[consigna.idioma] ?? [];
    return palabrasRef.includes(p);
  }
  if (consigna.tipo === 'idioma-cambio' && consigna.categoria) {
    // Válida si está en la categoría en cualquier idioma
    for (const lang of ['es','ca','en'] as Idioma[]) {
      if ((REFERENCIA[consigna.categoria]?.[lang] ?? []).includes(p)) return true;
    }
    return false;
  }
  return true;
}

const IDIOMA_LABEL: Record<Idioma, string> = { es: 'Castellano', ca: 'Catalán', en: 'Inglés' };
const IDIOMA_FLAG:  Record<Idioma, string> = { es: '🇪🇸', ca: '🟡', en: '🇬🇧' };

// ─── Hook: SpeechRecognition ──────────────────────────────────────────────────

type SRStatus = 'idle' | 'listening' | 'error' | 'unsupported';

interface UseSpeechReturn {
  status:    SRStatus;
  lastWord:  string;
  startListening: (lang: string) => void;
  stopListening:  () => void;
}

function useSpeechRecognition(
  onWord: (word: string) => void,
): UseSpeechReturn {
  const [status, setStatus]   = useState<SRStatus>('idle');
  const [lastWord, setLastWord] = useState('');
  const srRef = useRef<SpeechRecognition | null>(null);
  const langRef = useRef('es-ES');

  const startListening = useCallback((lang: string) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setStatus('unsupported'); return; }

    if (srRef.current) srRef.current.abort();

    const sr = new SR() as SpeechRecognition;
    sr.continuous      = true;
    sr.interimResults  = false;
    sr.lang            = lang;
    sr.maxAlternatives = 1;

    sr.onstart  = () => setStatus('listening');
    sr.onerror  = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setStatus('error');
    };
    sr.onresult = (e) => {
      const transcript = e.results[e.results.length - 1][0].transcript.trim();
      const words = transcript.split(/\s+/).filter(Boolean);
      words.forEach(w => {
        setLastWord(w);
        onWord(w);
      });
    };
    sr.onend = () => {
      // Restart automatically while we want listening
      if (srRef.current === sr) {
        try { sr.start(); } catch(_) {}
      }
    };

    srRef.current = sr;
    langRef.current = lang;
    try { sr.start(); } catch(_) { setStatus('error'); }
  }, [onWord]);

  const stopListening = useCallback(() => {
    if (srRef.current) {
      srRef.current.onend = null;
      srRef.current.abort();
      srRef.current = null;
    }
    setStatus('idle');
  }, []);

  useEffect(() => () => { srRef.current?.abort(); }, []);

  return { status, lastWord, startListening, stopListening };
}

// ─── Componente principal ─────────────────────────────────────────────────────

export const VoiceFlow: React.FC<VoiceFlowProps> = ({ onGameComplete }) => {
  const [fase, setFase]           = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [consignas]               = useState<Consigna[]>(() => generarConsignas());
  const [ronda, setRonda]         = useState(0);
  const [tiempo, setTiempo]       = useState(TIME_PER_ROUND);
  const [palabras, setPalabras]   = useState<PalabraRegistrada[]>([]);
  const [resultados, setResultados] = useState<RoundResult[]>([]);
  const [bloqueos, setBloqueos]   = useState(0);
  const [cambiosIdioma, setCambiosIdioma] = useState(0);

  const timerRef          = useRef<ReturnType<typeof setInterval> | null>(null);
  const roundStartRef     = useRef<number>(0);
  const lastWordTimeRef   = useRef<number>(0);
  const silenceTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const palabrasRef       = useRef<PalabraRegistrada[]>([]);
  const rondaRef          = useRef(0);
  const bloqueoRef        = useRef(0);
  const cambiosIdiomaRef  = useRef(0);
  const lastIdiomaRef     = useRef<Idioma | 'desconocido'>('desconocido');

  useEffect(() => { palabrasRef.current     = palabras; }, [palabras]);
  useEffect(() => { rondaRef.current        = ronda; }, [ronda]);
  useEffect(() => { bloqueoRef.current      = bloqueos; }, [bloqueos]);
  useEffect(() => { cambiosIdiomaRef.current= cambiosIdioma; }, [cambiosIdioma]);

  // ── Speech handler ──────────────────────────────────────────────────────

  const handleWord = useCallback((rawWord: string) => {
    const now       = Date.now();
    const timestamp = now - roundStartRef.current;
    const consigna  = consignas[rondaRef.current];
    if (!consigna) return;

    // Detectar idioma
    const idioma = detectarIdioma(rawWord);

    // Cambio de idioma respecto a la última palabra
    if (lastIdiomaRef.current !== 'desconocido' && idioma !== 'desconocido' && idioma !== lastIdiomaRef.current) {
      setCambiosIdioma(c => c + 1);
    }
    if (idioma !== 'desconocido') lastIdiomaRef.current = idioma;

    // Latencia
    const latencia = lastWordTimeRef.current === 0 ? 0 : now - lastWordTimeRef.current;
    lastWordTimeRef.current = now;

    // Silencio
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      setBloqueos(b => b + 1);
    }, SILENCE_THRESHOLD_MS);

    const p = rawWord.toLowerCase().trim();

    setPalabras(prev => {
      const esRepetida = prev.some(pw => pw.texto.toLowerCase() === p);
      const esValida   = !esRepetida && validarPalabra(rawWord, consigna);
      const nueva: PalabraRegistrada = { texto: p, idioma, timestamp, esRepetida, esValida, latencia };
      return [...prev, nueva];
    });
  }, [consignas]);

  const { status, lastWord, startListening, stopListening } = useSpeechRecognition(handleWord);

  // ── Timer ────────────────────────────────────────────────────────────────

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
  }, [ronda, fase]); // eslint-disable-line

  // ── Helpers ──────────────────────────────────────────────────────────────

  const idiomaToLang: Record<Idioma, string> = {
    es: 'es-ES', ca: 'ca-ES', en: 'en-US',
  };

  const iniciarRonda = useCallback((r: number) => {
    const consigna = consignas[r];
    roundStartRef.current   = Date.now();
    lastWordTimeRef.current = 0;
    lastIdiomaRef.current   = 'desconocido';
    setPalabras([]);
    setTiempo(TIME_PER_ROUND);
    setBloqueos(0);
    setCambiosIdioma(0);
    startListening(idiomaToLang[consigna.idioma]);
  }, [consignas, startListening]); // eslint-disable-line

  const empezarJuego = () => {
    setRonda(0);
    setResultados([]);
    setFase('jugando');
    setTimeout(() => iniciarRonda(0), 200);
  };

  const finalizarRonda = useCallback((timeout = false) => {
    clearInterval(timerRef.current!);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    stopListening();

    const r          = rondaRef.current;
    const consigna   = consignas[r];
    const pals       = palabrasRef.current;
    const totalB     = bloqueoRef.current;
    const totalCI    = cambiosIdiomaRef.current;

    const validas    = pals.filter(p => p.esValida).length;
    const repetidas  = pals.filter(p => p.esRepetida).length;
    const unicas     = pals.filter(p => !p.esRepetida).length;
    const latencias  = pals.filter(p => p.latencia > 0).map(p => p.latencia);
    const latMedia   = latencias.length ? latencias.reduce((a,b)=>a+b,0)/latencias.length : 0;
    const duracion   = TIME_PER_ROUND - (timeout ? 0 : tiempo); // segundos usados
    const velMedia   = duracion > 0 ? (pals.length / duracion) * 60 : 0;

    const resultado: RoundResult = {
      ronda:             r + 1,
      consigna,
      palabras:          pals,
      totalPalabras:     pals.length,
      palabrasUnicas:    unicas,
      palabrasRepetidas: repetidas,
      palabrasValidas:   validas,
      velocidadMedia:    Math.round(velMedia * 10) / 10,
      latenciaMedia:     Math.round(latMedia),
      bloqueos:          totalB,
      cambiosIdioma:     totalCI,
      timeout,
    };

    setResultados(prev => {
      const nuevos = [...prev, resultado];

      if (r + 1 >= TOTAL_ROUNDS) {
        setFase('fin');
        setTimeout(() => {
          const allWords = nuevos.flatMap(rr => rr.palabras);
          const wordsByLang: Record<string, number> = {};
          allWords.forEach(w => {
            const l = w.idioma;
            wordsByLang[l] = (wordsByLang[l] ?? 0) + 1;
          });
          onGameComplete({
            gameType: 'voiceflow',
            summary: {
              totalAnswers:        nuevos.length,
              correctAnswers:      nuevos.filter(rr => rr.palabrasValidas >= 5).length,
              accuracy:            Math.round(nuevos.reduce((a,rr)=>a+(rr.palabrasValidas/Math.max(rr.totalPalabras,1)),0)/nuevos.length*100),
              averageResponseTime: Math.round(nuevos.reduce((a,rr)=>a+rr.latenciaMedia,0)/nuevos.length),
            },
            detailedResults: nuevos,
            voiceMetrics: {
              totalWords:         allWords.length,
              uniqueWords:        nuevos.reduce((a,rr)=>a+rr.palabrasUnicas,0),
              repeatedWords:      nuevos.reduce((a,rr)=>a+rr.palabrasRepetidas,0),
              validWords:         nuevos.reduce((a,rr)=>a+rr.palabrasValidas,0),
              avgWordsPerMinute:  Math.round(nuevos.reduce((a,rr)=>a+rr.velocidadMedia,0)/nuevos.length*10)/10,
              avgLatencyMs:       Math.round(nuevos.reduce((a,rr)=>a+rr.latenciaMedia,0)/nuevos.length),
              totalBloqueos:      nuevos.reduce((a,rr)=>a+rr.bloqueos,0),
              totalCambiosIdioma: nuevos.reduce((a,rr)=>a+rr.cambiosIdioma,0),
              wordsByLanguage:    wordsByLang,
            },
          });
        }, 0);
      } else {
        setRonda(rr => rr + 1);
        setTimeout(() => iniciarRonda(r + 1), 700);
      }

      return nuevos;
    });
  }, [consignas, stopListening, tiempo, onGameComplete, iniciarRonda]); // eslint-disable-line

  // ── Timer colour ─────────────────────────────────────────────────────────

  const timerVariant = tiempo <= 10 ? 'red' : tiempo <= 20 ? 'yellow' : 'blue';
  const consignaActual = consignas[ronda];

  // ── RENDER: Instrucciones ─────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">VoiceFlow</h2>
          <p className="text-text-body text-sm font-sans max-w-sm">
            Di palabras en voz alta siguiendo la consigna de cada ronda. El juego puede pedirte palabras de
            una categoría, que empiecen por una letra, o que cambies de idioma.
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-36">
            <Repeat className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Rondas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TOTAL_ROUNDS}</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Tiempo/ronda</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIME_PER_ROUND}s</span>
          </Card>
          <Card className="items-center text-center min-w-36">
            <Languages className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">Idiomas</span>
            <span className="text-2xl font-bold text-brand-primary font-sans">3</span>
          </Card>
        </div>

        {/* Language badges */}
        <div className="flex gap-2 flex-wrap justify-center">
          {(['es','ca','en'] as Idioma[]).map(lang => (
            <div key={lang} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-surface text-brand-primary text-xs font-medium">
              <Globe className="w-3.5 h-3.5" />
              <span>{IDIOMA_LABEL[lang]}</span>
            </div>
          ))}
        </div>

        {/* Permisos de micro */}
        <div className="flex items-center gap-2 text-xs text-text-muted bg-state-info-subtle px-3 py-2 rounded-md">
          <Mic className="w-3.5 h-3.5 shrink-0" />
          <span>Se necesita permiso de micrófono para jugar.</span>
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
        <span className="text-5xl">🎤</span>
        <h2 className="text-xl font-bold text-text-main font-sans">¡Juego completado!</h2>
        <p className="text-text-muted text-sm font-sans">Procesando resultados…</p>
      </div>
    );
  }

  // ── RENDER: Jugando ───────────────────────────────────────────────────────

  const isListening = status === 'listening';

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

      {/* Consigna */}
      <Card className="w-full py-4 gap-2">
        <div className="w-full flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-text-muted uppercase tracking-widest font-medium font-sans">Consigna</span>
            <span className="text-base font-semibold text-text-main font-sans leading-snug">
              {consignaActual?.etiqueta}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Globe className="w-4 h-4 text-brand-primary" />
            <span className="text-sm font-medium text-brand-primary font-sans">
              {IDIOMA_FLAG[consignaActual?.idioma ?? 'es']} {IDIOMA_LABEL[consignaActual?.idioma ?? 'es']}
            </span>
          </div>
        </div>
      </Card>

      {/* Mic status */}
      <div className={[
        'flex items-center justify-center gap-3 py-5 rounded-xl border-2 transition-all duration-300',
        isListening
          ? 'border-brand-primary bg-brand-surface'
          : status === 'error'
            ? 'border-state-error bg-state-error-subtle'
            : 'border-border-line bg-bg-app',
      ].join(' ')}>
        {isListening ? (
          <>
            {/* Animated mic indicator */}
            <div className="relative flex items-center justify-center">
              <span className="absolute w-10 h-10 rounded-full bg-brand-primary/20 animate-ping" />
              <Mic className="relative w-6 h-6 text-brand-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-brand-primary font-sans">Escuchando…</span>
              {lastWord && (
                <span className="text-xs text-text-muted font-sans">Última: "{lastWord}"</span>
              )}
            </div>
          </>
        ) : status === 'error' ? (
          <>
            <AlertCircle className="w-6 h-6 text-state-error" />
            <span className="text-sm font-semibold text-state-error font-sans">Error de micrófono</span>
          </>
        ) : status === 'unsupported' ? (
          <>
            <MicOff className="w-6 h-6 text-text-muted" />
            <span className="text-sm text-text-muted font-sans">Navegador no compatible con reconocimiento de voz</span>
          </>
        ) : (
          <>
            <MicOff className="w-6 h-6 text-text-muted" />
            <span className="text-sm text-text-muted font-sans">Iniciando micrófono…</span>
          </>
        )}
      </div>

      {/* Live word counter */}
      <div className="flex gap-3">
        <Card className="flex-1 items-center py-2 gap-0.5">
          <span className="text-xl font-bold text-brand-primary tabular-nums font-sans">{palabras.length}</span>
          <span className="text-xs text-text-muted font-sans">Total</span>
        </Card>
        <Card className="flex-1 items-center py-2 gap-0.5">
          <span className="text-xl font-bold text-state-success tabular-nums font-sans">
            {palabras.filter(p => p.esValida).length}
          </span>
          <span className="text-xs text-text-muted font-sans">Válidas</span>
        </Card>
        <Card className="flex-1 items-center py-2 gap-0.5">
          <span className="text-xl font-bold text-state-warning tabular-nums font-sans">
            {palabras.filter(p => p.esRepetida).length}
          </span>
          <span className="text-xs text-text-muted font-sans">Repetidas</span>
        </Card>
        <Card className="flex-1 items-center py-2 gap-0.5">
          <span className="text-xl font-bold text-state-error tabular-nums font-sans">{bloqueos}</span>
          <span className="text-xs text-text-muted font-sans">Bloqueos</span>
        </Card>
      </div>

      {/* Words stream */}
      {palabras.length > 0 && (
        <div className="flex gap-1.5 flex-wrap max-h-28 overflow-y-auto">
          {[...palabras].reverse().map((p, i) => (
            <Tag
              key={i}
              label={p.texto}
              theme={p.esRepetida ? 'neutral' : p.esValida ? 'brand' : 'neutral'}
              className={p.esRepetida ? 'opacity-50 line-through' : ''}
            />
          ))}
        </div>
      )}

      {/* Submit early */}
      <div className="pt-2 border-t border-border-line flex justify-center">
        <Button
          onClick={() => finalizarRonda(false)}
          className="min-w-48"
        >
          Terminar ronda
        </Button>
      </div>
    </div>
  );
};

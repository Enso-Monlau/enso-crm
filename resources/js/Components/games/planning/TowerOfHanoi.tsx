import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Tag } from '../../ui/Tag';
import { Target, Timer, Layers, RotateCcw, PartyPopper, Hand, ArrowRight, Ban, CircleDot } from 'lucide-react';
import { TowerOfHanoiResult } from '../../../../schemas/gameSchemas';

// ─── Constants ────────────────────────────────────────────────────────────────

const NUM_DISCOS = 4;
const MIN_MOVIMIENTOS = 15; // 2^4 - 1
const TIEMPO_TOTAL = 180;

const COLORES = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

// ─── Types ────────────────────────────────────────────────────────────────────

interface Disco {
  id: number;
  tamaño: number;
  mesh: THREE.Mesh;
  torre: number;
}

interface Movimiento {
  idDisco: number;
  desde: number;
  hasta: number;
  timestamp: number;
}

interface GameSummary {
  gameType: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number;
    averageResponseTime: number;
    extraMoves: number;
    retries: number;
    minMoves: number;
    efficiency: number;
    strategy: string;
    completed: boolean;
  };
  detailedResults: {
    trialNumber: number;
    response: string;
    correct: boolean;
    responseTime: number;
    timestamp: number;
  }[];
}

interface TowerOfHanoiProps {
onGameComplete: (result: TowerOfHanoiResult) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const TowerOfHanoi: React.FC<TowerOfHanoiProps> = ({ onGameComplete }) => {
  const [fase, setFase] = useState<'instrucciones' | 'jugando' | 'fin'>('instrucciones');
  const [torres, setTorres] = useState<number[][]>([[], [], []]);
  const [discos, setDiscos] = useState<Disco[]>([]);
  const [discoSeleccionado, setDiscoSeleccionado] = useState<number | null>(null);
  const [historialMovimientos, setHistorialMovimientos] = useState<Movimiento[]>([]);
  const [reintentos, setReintentos] = useState(0);
  const [animando, setAnimando] = useState(false);
  const [tiempo, setTiempo] = useState(TIEMPO_TOTAL);

  const contenedorRef = useRef<HTMLDivElement>(null);
  const sceneRef      = useRef<THREE.Scene | null>(null);
  const cameraRef     = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef   = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameRef  = useRef<number | null>(null);
  const timerRef      = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs para evitar closures en callbacks
  const torreRef            = useRef<number[][]>([[], [], []]);
  const discosRef           = useRef<Disco[]>([]);
  const historialRef        = useRef<Movimiento[]>([]);
  const reintentosRef       = useRef(0);
  const discoSeleccionadoRef= useRef<number | null>(null);
  const gameStartRef        = useRef<number>(0);

  useEffect(() => { torreRef.current             = torres;              }, [torres]);
  useEffect(() => { discosRef.current            = discos;              }, [discos]);
  useEffect(() => { historialRef.current         = historialMovimientos; }, [historialMovimientos]);
  useEffect(() => { reintentosRef.current        = reintentos;          }, [reintentos]);
  useEffect(() => { discoSeleccionadoRef.current = discoSeleccionado;   }, [discoSeleccionado]);

  // ── Timer ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (fase !== 'jugando') return;

    timerRef.current = setInterval(() => {
      setTiempo(t => {
        if (t <= 1) {
          clearInterval(timerRef.current!);
          terminarJuego(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current!);
  }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Three.js ───────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!contenedorRef.current || fase !== 'jugando') return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      50,
      contenedorRef.current.clientWidth / contenedorRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 8, 12);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(contenedorRef.current.clientWidth, contenedorRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    contenedorRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Luces
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const luz = new THREE.DirectionalLight(0xffffff, 0.8);
    luz.position.set(5, 10, 5);
    luz.castShadow = true;
    scene.add(luz);
    const puntoLuz = new THREE.PointLight(0x5d44a6, 0.5);
    puntoLuz.position.set(0, 5, 0);
    scene.add(puntoLuz);

    // Base
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.3, 4),
      new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.3, roughness: 0.7 })
    );
    base.position.y = -0.15;
    base.receiveShadow = true;
    scene.add(base);

    // Palos
    [-4, 0, 4].forEach(x => {
      const palo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 5, 16),
        new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.6, roughness: 0.4 })
      );
      palo.position.set(x, 2.5, 0);
      palo.castShadow = true;
      scene.add(palo);
    });

    // Discos
    const discosIniciales: Disco[] = [];
    const torresIniciales: number[][] = [[], [], []];

    for (let i = 0; i < NUM_DISCOS; i++) {
      const tamaño = (NUM_DISCOS - i) * 0.5 + 0.5;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(tamaño, tamaño, 0.3, 32),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(COLORES[i % COLORES.length]),
          metalness: 0.3,
          roughness: 0.5,
        })
      );
      mesh.position.set(-4, 0.15 + i * 0.3, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      discosIniciales.push({ id: i, tamaño, mesh, torre: 0 });
      torresIniciales[0].push(i);
    }

    setDiscos(discosIniciales);
    setTorres(torresIniciales);

    const animar = () => {
      animFrameRef.current = requestAnimationFrame(animar);
      renderer.render(scene, camera);
    };
    animar();

    const handleResize = () => {
      if (!contenedorRef.current) return;
      camera.aspect = contenedorRef.current.clientWidth / contenedorRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(contenedorRef.current.clientWidth, contenedorRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (contenedorRef.current && renderer.domElement) {
        contenedorRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [fase]);

  // ── Game logic ─────────────────────────────────────────────────────────────

  const empezarJuego = () => {
    setFase('jugando');
    setHistorialMovimientos([]);
    setReintentos(0);
    setTiempo(TIEMPO_TOTAL);
    gameStartRef.current = Date.now();
  };

  const seleccionarTorre = (indiceTorre: number) => {
    if (animando) return;

    const torresActuales   = torreRef.current;
    const discosActuales   = discosRef.current;
    const seleccionado     = discoSeleccionadoRef.current;

    if (seleccionado === null) {
      if (torresActuales[indiceTorre].length === 0) return;
      const idDiscoSuperior = torresActuales[indiceTorre][torresActuales[indiceTorre].length - 1];
      const disco = discosActuales.find(d => d.id === idDiscoSuperior);
      if (disco) disco.mesh.position.y += 0.5;
      setDiscoSeleccionado(idDiscoSuperior);
    } else {
      const disco = discosActuales.find(d => d.id === seleccionado);
      if (!disco) return;

      const torreOrigen = disco.torre;

      if (torreOrigen === indiceTorre) {
        disco.mesh.position.y -= 0.5;
        setDiscoSeleccionado(null);
        return;
      }

      const torreDestino = torresActuales[indiceTorre];
      if (torreDestino.length > 0) {
        const discoArriba = discosActuales.find(d => d.id === torreDestino[torreDestino.length - 1]);
        if (discoArriba && disco.tamaño > discoArriba.tamaño) {
          animarInvalido(disco);
          return;
        }
      }

      moverDisco(seleccionado, torreOrigen, indiceTorre);
    }
  };

  const moverDisco = (idDisco: number, desde: number, hasta: number) => {
    setAnimando(true);

    const disco = discosRef.current.find(d => d.id === idDisco);
    if (!disco) return;

    const posicionesX = [-4, 0, 4];
    const targetX     = posicionesX[hasta];
    const targetY     = 0.15 + torreRef.current[hasta].length * 0.3;
    const startPos    = disco.mesh.position.clone();
    const duracion    = 800;
    const inicio      = Date.now();

    const animar = () => {
      const progreso = Math.min((Date.now() - inicio) / duracion, 1);

      if (progreso < 0.33) {
        disco.mesh.position.y = startPos.y + (5 - startPos.y) * (progreso / 0.33);
      } else if (progreso < 0.67) {
        const p = (progreso - 0.33) / 0.34;
        disco.mesh.position.x = startPos.x + (targetX - startPos.x) * p;
        disco.mesh.position.y = 5;
      } else {
        const p = (progreso - 0.67) / 0.33;
        disco.mesh.position.x = targetX;
        disco.mesh.position.y = 5 - (5 - targetY) * p;
      }

      if (progreso < 1) {
        requestAnimationFrame(animar);
      } else {
        disco.mesh.position.set(targetX, targetY, 0);
        disco.torre = hasta;

        const nuevasTorres = torreRef.current.map((torre, idx) => {
          if (idx === desde) return torre.filter(id => id !== idDisco);
          if (idx === hasta) return [...torre, idDisco];
          return torre;
        });

        setTorres(nuevasTorres);
        setDiscos(discosRef.current.map(d => d.id === idDisco ? { ...d, torre: hasta } : d));
        setDiscoSeleccionado(null);
        setAnimando(false);

        const nuevoMovimiento: Movimiento = { idDisco, desde, hasta, timestamp: Date.now() };
        setHistorialMovimientos(prev => {
          const nuevo = [...prev, nuevoMovimiento];
          historialRef.current = nuevo;
          if (nuevasTorres[2].length === NUM_DISCOS) {
            setTimeout(() => terminarJuego(true), 500);
          }
          return nuevo;
        });
      }
    };

    animar();
  };

  const animarInvalido = (disco: Disco) => {
    const yOriginal = disco.mesh.position.y;
    let sacudidas = 0;

    const sacudir = () => {
      if (sacudidas >= 6) {
        disco.mesh.position.y = yOriginal - 0.5;
        setDiscoSeleccionado(null);
        return;
      }
      disco.mesh.position.y = yOriginal + (sacudidas % 2 === 0 ? 0.1 : -0.1);
      sacudidas++;
      setTimeout(sacudir, 50);
    };

    sacudir();
    setReintentos(prev => prev + 1);
  };

  const reiniciarPuzzle = () => {
    if (animando) return;
    setReintentos(prev => prev + 1);

    discosRef.current.forEach((disco, i) => {
      disco.mesh.position.set(-4, 0.15 + i * 0.3, 0);
      disco.torre = 0;
    });

    const torresReset: number[][] = [[], [], []];
    for (let i = 0; i < NUM_DISCOS; i++) torresReset[0].push(i);

    setTorres(torresReset);
    setDiscoSeleccionado(null);
    setHistorialMovimientos([]);
  };

  const terminarJuego = (completado: boolean) => {
    clearInterval(timerRef.current!);
    setFase('fin');

    const totalMovimientos   = historialRef.current.length;
    const eficiencia         = totalMovimientos > 0 ? MIN_MOVIMIENTOS / totalMovimientos : 0;
    const reintentosFinales  = reintentosRef.current;

    let estrategia = 'reactiva';
    if (eficiencia > 0.85)          estrategia = 'óptima';
    else if (eficiencia > 0.6)      estrategia = 'planificada';
    else if (reintentosFinales > 3) estrategia = 'ensayo y error';

    setTimeout(() => {
      onGameComplete({
        numErrors: Math.max(0, totalMovimientos - MIN_MOVIMIENTOS),
        duration: Date.now() - gameStartRef.current,
        detail: [
          {
            gameType: 'tower-of-hanoi',
            totalAnswers:        totalMovimientos,
            correctAnswers:      completado ? 1 : 0,
            accuracy:            completado ? 100 : 0,
            averageResponseTime: 0,
            extraMoves:          Math.max(0, totalMovimientos - MIN_MOVIMIENTOS),
            retries:             reintentosFinales,
            minMoves:            MIN_MOVIMIENTOS,
            efficiency:          Math.round(eficiencia * 100),
            strategy:            estrategia,
            completed:           completado,
            detailedResults: historialRef.current.map((mov, idx) => ({
              trialNumber: idx + 1,
              response:    `Disco ${mov.idDisco + 1}: ${mov.desde + 1}→${mov.hasta + 1}`,
              correct:     true,
              responseTime: idx > 0
                ? mov.timestamp - historialRef.current[idx - 1].timestamp
                : 0,
              timestamp: mov.timestamp,
            })),
          }
        ],
      });
    }, 0);
  };

  // ── Timer badge color ─────────────────────────────────────────────────────

  const timerVariant = tiempo <= 10 ? 'red' : tiempo <= 30 ? 'yellow' : 'blue';

  // ── Extra moves ───────────────────────────────────────────────────────────

  const extraMoves = Math.max(0, historialMovimientos.length - MIN_MOVIMIENTOS);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Instrucciones
  // ─────────────────────────────────────────────────────────────────────────

  if (fase === 'instrucciones') {
    return (
      <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-text-main font-sans">Torre de Hanoi</h2>
          <p className="text-text-body text-sm font-sans max-w-sm mx-auto">
            Mueve todos los discos desde la torre de <strong className="text-text-main">Origen</strong> hasta la torre de <strong className="text-text-main">Destino</strong> (la de la derecha).
            ¡Nunca puedes poner un disco grande encima de uno pequeño!
          </p>
        </div>

        {/* Info cards */}
        <div className="flex gap-4 flex-wrap justify-center">
          <Card className="items-center text-center min-w-40">
            <Layers className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Número de discos
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{NUM_DISCOS}</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <Target className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Movimientos mínimos
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{MIN_MOVIMIENTOS}</span>
          </Card>

          <Card className="items-center text-center min-w-40">
            <Timer className="w-7 h-7 text-brand-primary" />
            <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
              Tiempo límite
            </span>
            <span className="text-2xl font-bold text-brand-primary font-sans">{TIEMPO_TOTAL / 60} min</span>
          </Card>
        </div>

        {/* Rules */}
        <Card className="w-full max-w-md gap-3">
          <span className="text-sm font-semibold text-text-main font-sans">Reglas del juego</span>
          <ul className="flex flex-col gap-2 w-full">
            {[
              { icon: <Hand className="w-4 h-4 shrink-0 text-brand-primary" />,      text: 'Haz clic en una torre para seleccionar el disco de arriba' },
              { icon: <ArrowRight className="w-4 h-4 shrink-0 text-brand-primary" />, text: 'Haz clic en otra torre para moverlo ahí' },
              { icon: <Ban className="w-4 h-4 shrink-0 text-state-error" />,          text: 'No puedes poner un disco grande encima de uno pequeño' },
              { icon: <CircleDot className="w-4 h-4 shrink-0 text-brand-primary" />,  text: 'Mueve todos los discos a la torre de la derecha' },
            ].map(({ icon, text }) => (
              <li
                key={text}
                className="flex items-start gap-2.5 text-sm text-text-body font-sans bg-bg-app rounded-md px-3 py-2"
              >
                {icon}
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Button onClick={empezarJuego} className="px-8 h-11 text-base">
          Comenzar juego
        </Button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Fin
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
  // RENDER: Jugando
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4 p-4">

      {/* Header bar */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            label={`${historialMovimientos.length} movimientos`}
            variant="blue"
            withDot={false}
            className="h-7 px-3 text-sm font-semibold"
          />
          {extraMoves > 0 && (
            <Badge
              label={`+${extraMoves} extra`}
              variant="yellow"
              withDot={false}
              className="h-7 px-3 text-sm font-semibold"
            />
          )}
          {reintentos > 0 && (
            <Badge
              label={`${reintentos} reintentos`}
              variant="gray"
              withDot={false}
              className="h-7 px-3 text-sm"
            />
          )}
        </div>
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
          style={{ width: `${(tiempo / TIEMPO_TOTAL) * 100}%` }}
        />
      </div>

      {/* Three.js canvas */}
      <div
        ref={contenedorRef}
        className="w-full rounded-lg overflow-hidden shadow-[0px_1px_3px_0px_rgba(0,0,0,0.25)]"
        style={{ minHeight: '320px', height: '360px' }}
      />

      {/* Tower buttons */}
      <div className="grid grid-cols-3 gap-3">
        {(['Origen', 'Auxiliar', 'Destino'] as const).map((nombre, idx) => {
          const isSelected = discoSeleccionado !== null &&
            discos.find(d => d.id === discoSeleccionado)?.torre === idx;
          const count = torres[idx]?.length ?? 0;

          return (
            <button
              key={idx}
              onClick={() => seleccionarTorre(idx)}
              disabled={animando}
              className={[
                'flex flex-col items-center gap-1 px-3 py-3 rounded-lg border-2',
                'text-sm font-semibold font-sans transition-all duration-150 select-none',
                'focus:outline-2 focus:outline-offset-2 focus:outline-brand-primary',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                isSelected
                  ? 'bg-brand-primary border-brand-primary text-white shadow-md'
                  : 'bg-bg-card border-border-line text-text-main hover:border-brand-primary/50 hover:bg-brand-surface',
              ].join(' ')}
            >
              <span className="uppercase tracking-wide text-xs font-bold">{nombre}</span>
              <span className={`text-xs ${isSelected ? 'text-white/80' : 'text-text-muted'}`}>
                {count} disco{count !== 1 ? 's' : ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* Disco seleccionado tag */}
      {discoSeleccionado !== null && (
        <div className="flex gap-1.5 flex-wrap">
          <Tag
            label={`Disco ${discoSeleccionado + 1} seleccionado`}
            theme="brand"
          />
        </div>
      )}

      {/* Controls */}
      <div className="pt-2 border-t border-border-line flex justify-center">
        <Button
          variant="secondary"
          icon={<RotateCcw className="w-4 h-4" />}
          onClick={reiniciarPuzzle}
          disabled={animando || historialMovimientos.length === 0}
          className="min-w-48"
        >
          Reiniciar puzzle
        </Button>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Target, Zap, Trophy, MousePointer2 } from "lucide-react";
import { VisualSearchResult } from "../../../../schemas/gameSchemas";

// --- Esquema de Validación con Zod ---
const TrialResultSchema = z.object({
    id: z.string().uuid(),
    found: z.boolean(),
    responseTime: z.number(),
    omission: z.boolean(),
    distractorCount: z.number(),
    timestamp: z.number(),
});

const GameSummarySchema = z.object({
    gameId: z.string().uuid(),
    gameType: z.literal("visualsearch"),
    summary: z.object({
        totalTrials: z.number(),
        correctAnswers: z.number(),
        accuracy: z.number(),
        averageResponseTime: z.number(),
        fatigueIndex: z.number().nullable(),
    }),
    detailedResults: z.array(TrialResultSchema),
});

type TrialResult = z.infer<typeof TrialResultSchema>;

interface VisualSearchProps {
onGameComplete: (result: VisualSearchResult) => void;
}

// --- Constantes del Juego ---
const TOTAL_TRIALS = 8;
const TIME_LIMIT = 10; // Segundos por ronda
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 400;

export const VisualSearch: React.FC<VisualSearchProps> = ({
    onGameComplete,
}) => {
    const [gamePhase, setGamePhase] = useState<
        "instructions" | "playing" | "finished"
    >("instructions");
    const [trialIndex, setTrialIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
    const [results, setResults] = useState<TrialResult[]>([]);

    // Refs para Three.js y Lógica
    const mountRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const requestRef = useRef<number | null>(null);
    const trialStartTime = useRef<number>(0);
    const gameId = useRef(uuidv4());
    const gameStartRef = useRef<number>(0);

    // --- Lógica de Finalización ---
    const finishGame = useCallback(
        (finalResults: TrialResult[]) => {
            const correct = finalResults.filter((r) => r.found).length;
            const avgRT =
                finalResults.reduce((acc, r) => acc + r.responseTime, 0) /
                finalResults.length;

            // Cálculo de fatiga (Diferencia RT entre 2ª mitad y 1ª mitad)
            const half = Math.floor(finalResults.length / 2);
            const firstHalfRT =
                finalResults
                    .slice(0, half)
                    .reduce((a, b) => a + b.responseTime, 0) / half;
            const secondHalfRT =
                finalResults
                    .slice(half)
                    .reduce((a, b) => a + b.responseTime, 0) /
                (finalResults.length - half);

            onGameComplete({
                numErrors: finalResults.filter((r) => r.omission).length,
                duration: Date.now() - gameStartRef.current,
                detail: [
                    {
                        gameType:     'visualsearch',
                        gameId:       gameId.current,
                        totalTrials:  finalResults.length,
                        totalAnswers: finalResults.length,
                        correctAnswers: correct,
                        accuracy: correct / finalResults.length,
                        averageResponseTime: avgRT,
                        fatigueIndex: secondHalfRT - firstHalfRT,
                        detailedResults: finalResults,
                    },
                ],
            });
            setGamePhase("finished");
        },
        [onGameComplete],
    );

    // --- Inicialización de Three.js ---
    const initThreeScene = useCallback(
        (isTargetFound: (found: boolean) => void) => {
            if (!mountRef.current) return;

            // 1. Escena y Cámara
            const scene = new THREE.Scene();
            scene.background = new THREE.Color(0xf9fafb);
            const camera = new THREE.PerspectiveCamera(
                75,
                CANVAS_WIDTH / CANVAS_HEIGHT,
                0.1,
                1000,
            );
            camera.position.z = 5;

            const renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(CANVAS_WIDTH, CANVAS_HEIGHT);
            mountRef.current.appendChild(renderer.domElement);

            // 2. Luces
            const light = new THREE.PointLight(0xffffff, 1, 100);
            light.position.set(5, 5, 5);
            scene.add(light, new THREE.AmbientLight(0x404040));

            // 3. Objetos (Distractores + Objetivo)
            const distractorCount = 15 + trialIndex * 3;
            const shapes: THREE.Mesh[] = [];

            // Crear Objetivo (Esfera Roja)
            const targetGeo = new THREE.SphereGeometry(0.3, 32, 32);
            const targetMat = new THREE.MeshStandardMaterial({
                color: 0xef4444,
            });
            const targetMesh = new THREE.Mesh(targetGeo, targetMat);
            targetMesh.userData = { isTarget: true };
            targetMesh.position.set(
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 5,
                0,
            );
            scene.add(targetMesh);
            shapes.push(targetMesh);

            // Crear Distractores (Cubos Azules)
            for (let i = 0; i < distractorCount; i++) {
                const distGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
                const distMat = new THREE.MeshStandardMaterial({
                    color: 0x3b82f6,
                });
                const distMesh = new THREE.Mesh(distGeo, distMat);
                distMesh.position.set(
                    (Math.random() - 0.5) * 8,
                    (Math.random() - 0.5) * 5,
                    0,
                );
                distMesh.userData = {
                    vx: (Math.random() - 0.5) * 0.05,
                    vy: (Math.random() - 0.5) * 0.05,
                };
                scene.add(distMesh);
                shapes.push(distMesh);
            }

            // 4. Interacción (Raycaster)
            const raycaster = new THREE.Raycaster();
            const mouse = new THREE.Vector2();

            const onClick = (event: MouseEvent) => {
                const rect = renderer.domElement.getBoundingClientRect();
                mouse.x = ((event.clientX - rect.left) / CANVAS_WIDTH) * 2 - 1;
                mouse.y = -((event.clientY - rect.top) / CANVAS_HEIGHT) * 2 + 1;

                raycaster.setFromCamera(mouse, camera);
                const intersects = raycaster.intersectObjects(shapes);

                if (intersects.length > 0) {
                    isTargetFound(!!intersects[0].object.userData.isTarget);
                }
            };

            renderer.domElement.addEventListener("click", onClick);

            // 5. Animación
            const animate = () => {
                shapes.forEach((s) => {
                    if (!s.userData.isTarget) {
                        s.position.x += s.userData.vx;
                        s.position.y += s.userData.vy;
                        // Rebote simple
                        if (Math.abs(s.position.x) > 4) s.userData.vx *= -1;
                        if (Math.abs(s.position.y) > 2.5) s.userData.vy *= -1;
                    }
                    s.rotation.x += 0.01;
                    s.rotation.y += 0.01;
                });
                renderer.render(scene, camera);
                requestRef.current = requestAnimationFrame(animate);
            };
            animate();

            return () => {
                renderer.domElement.removeEventListener("click", onClick);
                renderer.dispose();
                if (mountRef.current)
                    mountRef.current.removeChild(renderer.domElement);
            };
        },
        [trialIndex],
    );

    // --- Ciclo de Vida del Trial ---
    const startTrial = useCallback(() => {
        trialStartTime.current = Date.now();
        setTimeLeft(TIME_LIMIT);

        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    handleResult(false, true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    }, [trialIndex]);

    const handleResult = (found: boolean, omission: boolean = false) => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);

        const newResult: TrialResult = {
            id: uuidv4(),
            found,
            omission,
            responseTime: Date.now() - trialStartTime.current,
            distractorCount: 15 + trialIndex * 3,
            timestamp: Date.now(),
        };

        const updatedResults = [...results, newResult];
        setResults(updatedResults);

        if (trialIndex + 1 < TOTAL_TRIALS) {
            setTrialIndex((prev) => prev + 1);
        } else {
            finishGame(updatedResults);
        }
    };

    useEffect(() => {
        if (gamePhase === "playing") {
            if (trialIndex === 0) {
                gameStartRef.current = Date.now();
            }
            const cleanup = initThreeScene((found) => {
                if (found) handleResult(true);
            });
            startTrial();
            return () => {
                cleanup?.();
                if (timerRef.current) clearInterval(timerRef.current);
                if (requestRef.current)
                    cancelAnimationFrame(requestRef.current);
            };
        }
    }, [gamePhase, trialIndex]);

    // --- Renders ---
    if (gamePhase === "instructions") {
        return (
            <div className="flex flex-col items-center justify-center gap-6 p-8 min-h-96">
                <div className="text-center space-y-4">
                    <h2 className="text-3xl font-bold text-brand-primary font-sans">
                        Atención Selectiva 3D
                    </h2>
                    <p className="text-text-body max-w-md">
                        Encuentra la <strong>esfera roja</strong> entre los
                        cubos azules en movimiento. Sé rápido: la fatiga puede
                        afectar tu rendimiento.
                    </p>
                </div>
                <div className="flex gap-4">
                    <Card className="p-4 items-center min-w-32">
                        <Target className="text-brand-primary mb-2" />
                        <span className="text-xs uppercase font-bold text-text-muted">
                            Objetivo
                        </span>
                        <span className="text-sm">Esfera Roja</span>
                    </Card>
                    <Card className="p-4 items-center min-w-32">
                        <MousePointer2 className="text-brand-primary mb-2" />
                        <span className="text-xs uppercase font-bold text-text-muted">
                            Interacción
                        </span>
                        <span className="text-sm">Clic Izquierdo</span>
                    </Card>
                </div>
                <Button
                    onClick={() => setGamePhase("playing")}
                    className="h-12 px-10 text-lg"
                >
                    Empezar Test
                </Button>
            </div>
        );
    }

    if (gamePhase === "finished") {
        return (
            <div className="flex flex-col items-center justify-center gap-4 min-h-96">
                <Trophy className="w-16 h-16 text-yellow-500 animate-bounce" />
                <h2 className="text-2xl font-bold font-sans">
                    ¡Test Finalizado!
                </h2>
                <p className="text-text-muted">
                    Analizando datos de atención y fatiga...
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 p-4 items-center">
            <div className="w-full flex justify-between items-center max-w-[600px]">
                <Badge
                    label={`Ronda ${trialIndex + 1} / ${TOTAL_TRIALS}`}
                    variant="blue"
                />
                <Badge
                    label={`Tiempo: ${timeLeft}s`}
                    variant={timeLeft < 4 ? "red" : "blue"}
                />
            </div>

            <div
                ref={mountRef}
                className="rounded-xl border-2 border-border-line overflow-hidden shadow-inner bg-white cursor-crosshair"
                style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
            />

            <div className="w-full max-w-[600px] space-y-2">
                <div className="flex justify-between text-xs text-text-muted font-medium">
                    <span>Progreso de la sesión</span>
                    <span>
                        {Math.round(((trialIndex + 1) / TOTAL_TRIALS) * 100)}%
                    </span>
                </div>
                <div className="w-full h-2 bg-border-line rounded-full overflow-hidden">
                    <div
                        className="h-full bg-brand-primary transition-all duration-500"
                        style={{
                            width: `${((trialIndex + 1) / TOTAL_TRIALS) * 100}%`,
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

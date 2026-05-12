import React, { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import * as Tone from "tone";
import { v4 as uuidv4 } from "uuid";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Music, Zap, MousePointer2 } from "lucide-react";
import { RhythmMemoryResult } from "../../../../schemas/gameSchemas";

interface RhythmAttempt {
    id: string;
    expectedTime: number;
    actualTime: number;
    offset: number;
}

interface RoundResult {
    round: number;
    success: boolean;
    avgOffset: number;
    attempts: RhythmAttempt[];
}

interface GameSummary {
    gameType: string;
    summary: {
        totalRounds: number;
        completedRounds: number;
        avgPrecision: number;
        totalAnswers: number;
        correctAnswers: number;
        accuracy: number;
        averageResponseTime: number;
    };
    detailedResults: RoundResult[];
}

interface RhythmMemoryProps {
onGameComplete: (result: RhythmMemoryResult) => void;
}

const TOTAL_ROUNDS = 5;

export const RhythmMemory: React.FC<RhythmMemoryProps> = ({
    onGameComplete,
}) => {
    const [gamePhase, setGamePhase] = useState<
        "instructions" | "playing" | "reproducing" | "finished"
    >("instructions");
    const [round, setRound] = useState(0);
    const [results, setResults] = useState<RoundResult[]>([]);

    const mountRef = useRef<HTMLDivElement>(null);
    const sphereRef = useRef<THREE.Mesh | null>(null);
    const synthRef = useRef<Tone.Synth | null>(null);

    const patternStartTime = useRef<number>(0);
    const currentPattern = useRef<number[]>([]);
    const userAttempts = useRef<RhythmAttempt[]>([]);
    const gameStartRef = useRef<number>(0);

    // --- Three.js Setup (Visual) ---
    useEffect(() => {
        if (gamePhase === "instructions" || !mountRef.current) return;

        const container = mountRef.current;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xf9fafb);
        const camera = new THREE.PerspectiveCamera(
            75,
            container.clientWidth / container.clientHeight,
            0.1,
            1000,
        );
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);

        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(1, 32, 32),
            new THREE.MeshStandardMaterial({
                color: 0x6366f1,
                emissive: 0x4338ca,
                emissiveIntensity: 0.5,
            }),
        );
        scene.add(sphere);
        sphereRef.current = sphere;

        // Crear la luz
        const pointLight = new THREE.PointLight(0xffffff, 1, 100);

        // Configurar la posición (esto es lo que fallaba en la cadena)
        pointLight.position.set(5, 5, 5);

        // Añadir a la escena
        scene.add(pointLight);
        scene.add(new THREE.AmbientLight(0x404040));
        camera.position.z = 3;

        let frameId: number;
        const animate = () => {
            frameId = requestAnimationFrame(animate);
            sphere.rotation.y += 0.01;
            sphere.scale.lerp(new THREE.Vector3(1, 1, 1), 0.15);
            renderer.render(scene, camera);
        };
        animate();

        return () => {
            cancelAnimationFrame(frameId);
            renderer.dispose();
            if (container) container.innerHTML = "";
        };
    }, [gamePhase]);

    // --- Audio Logic (Tone.js) ---
    const initAudio = async () => {
        await Tone.start(); // Desbloquea el audio en el navegador
        if (!synthRef.current) {
            synthRef.current = new Tone.Synth({
                oscillator: { type: "triangle" }, // Triangle es mucho más audible que sine
                envelope: {
                    attack: 0.005,
                    decay: 0.1,
                    sustain: 0.5, // Sustain un poco más alto
                    release: 1,
                },
                volume: 8, // Subir el volumen en 8 decibelios
            }).toDestination();
        }
        Tone.Transport.start(); // ¡CRÍTICO: El transporte debe estar encendido!
    };

    const pulseVisual = () => {
        if (sphereRef.current) sphereRef.current.scale.set(1.6, 1.6, 1.6);
    };

    const playPattern = async () => {
        await initAudio();

        setGamePhase("playing");
        userAttempts.current = [];

        if (gameStartRef.current === 0) {
            gameStartRef.current = Date.now();
        }

        const length = 3 + round;
        const pattern: number[] = [];
        let accumulated = 0;
        for (let i = 0; i < length; i++) {
            pattern.push(accumulated);
            accumulated += 600 + (Math.random() > 0.8 ? 400 : 0);
        }
        currentPattern.current = pattern;

        // Limpiar eventos anteriores del Transport
        Tone.Transport.stop();
        Tone.Transport.position = 0;
        Tone.Transport.cancel(0);
        Tone.Transport.start();

        const delay = 0.5;

        pattern.forEach((ms) => {
            const seconds = ms / 1000;
            Tone.Transport.schedule((time) => {
                synthRef.current?.triggerAttackRelease("C4", "16n", time);
                Tone.Draw.schedule(() => pulseVisual(), time);
            }, seconds + delay);
        });

        const lastSeconds = pattern[pattern.length - 1] / 1000;
        Tone.Transport.schedule(
            (time) => {
                Tone.Draw.schedule(() => {
                    setGamePhase("reproducing");
                    patternStartTime.current = Tone.now();
                }, time);
            },
            lastSeconds + delay + 0.6,
        );
    };

    const handleUserHit = () => {
        if (gamePhase !== "reproducing") return;

        const now = Tone.now();
        const elapsedTime = (now - patternStartTime.current) * 1000;
        const expectedTime =
            currentPattern.current[userAttempts.current.length];

        synthRef.current?.triggerAttackRelease("G4", "16n");
        pulseVisual();

        userAttempts.current.push({
            id: uuidv4(),
            expectedTime,
            actualTime: elapsedTime,
            offset: Math.abs(elapsedTime - expectedTime),
        });

        if (userAttempts.current.length === currentPattern.current.length) {
            processRound();
        }
    };

    const processRound = () => {
        const avg =
            userAttempts.current.reduce((acc, a) => acc + a.offset, 0) /
            userAttempts.current.length;
        const res = {
            round: round + 1,
            success: avg < 300,
            avgOffset: avg,
            attempts: [...userAttempts.current],
        };

        const newResults = [...results, res];
        setResults(newResults);

        if (round + 1 < TOTAL_ROUNDS) {
            setRound((r) => r + 1);
            setTimeout(() => playPattern(), 1000);
        } else {
            const completed = newResults.filter((r) => r.success).length;
            const avgOffsetOverall = newResults.reduce((acc, r) => acc + r.avgOffset, 0) / TOTAL_ROUNDS;

            onGameComplete({
                numErrors: TOTAL_ROUNDS - completed,
                duration: Date.now() - gameStartRef.current,
                detail: [
                    {
                        gameType: "rhythmMemory",
                        totalRounds: TOTAL_ROUNDS,
                        completedRounds: completed,
                        avgPrecision: avgOffsetOverall,
                        totalAnswers: TOTAL_ROUNDS,
                        correctAnswers: completed,
                        accuracy: Math.round((completed / TOTAL_ROUNDS) * 100),
                        averageResponseTime: avgOffsetOverall,
                        detailedResults: newResults,
                    }
                ],
            });
            setGamePhase("finished");
        }
    };

    // Keyboard support
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === "Space") {
                e.preventDefault();
                handleUserHit();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [gamePhase]);

    if (gamePhase === "instructions") {
        return (
            <div className="flex flex-col items-center justify-center gap-6 p-6 min-h-96">
                <h2 className="text-2xl font-bold text-text-main">
                    Memoria Rítmica
                </h2>
                <p className="text-text-body text-center max-w-sm">
                    Escucha el patrón y repítelo con la <b>Barra Espaciadora</b>{" "}
                    o haciendo clic.
                </p>
                <Button onClick={playPattern}>Comenzar Juego</Button>
            </div>
        );
    }

    if (gamePhase === "finished")
        return (
            <div className="p-10 text-center font-bold">
                ¡Prueba completada!
            </div>
        );

    return (
        <div className="flex flex-col gap-4 p-4 items-center">
            <div className="flex justify-between w-full max-w-md">
                <Badge label={`Escena ${round + 1}`} variant="blue" />
                <Badge
                    label={
                        gamePhase === "playing" ? "Escucha..." : "¡Tu turno!"
                    }
                    variant={gamePhase === "playing" ? "yellow" : "green"}
                />
            </div>
            <div
                ref={mountRef}
                onClick={handleUserHit}
                className="w-full max-w-md aspect-video rounded-xl border-2 border-border-line bg-white shadow-lg cursor-pointer"
            />
            <p className="text-text-muted text-xs italic">
                Haz clic o pulsa Espacio siguiendo el ritmo
            </p>
        </div>
    );
};

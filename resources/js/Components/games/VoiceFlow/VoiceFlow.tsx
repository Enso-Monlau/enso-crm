import React, { useState, useEffect, useRef, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import i18next from "i18next";
import {
    Mic,
    MicOff,
    Globe,
    RotateCcw,
    Trophy,
    Timer,
    AlertCircle,
} from "lucide-react";

import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Badge } from "../../ui/Badge";

// ─── Esquemas de Validación (Zod) ───────────────────────────────────────────

const WordEntrySchema = z.object({
    id: z.string().uuid(),
    word: z.string(),
    language: z.string(),
    timestamp: z.number(),
    latency: z.number(), // tiempo desde la palabra anterior
    isDuplicate: z.boolean(),
});

const GameSummarySchema = z.object({
    gameType: z.literal("voiceFluency"),
    summary: {
        totalWords: z.number(),
        uniqueWords: z.number(),
        averageLatency: z.number(),
        wordsPerMinute: z.number(),
    },
    detailedResults: z.array(WordEntrySchema),
    languageBreakdown: z.record(z.string(), z.number()),
});

type WordEntry = z.infer<typeof WordEntrySchema>;
type GameSummary = z.infer<typeof GameSummarySchema>;

// ─── Configuración ──────────────────────────────────────────────────────────

const LANGUAGES = [
    { code: "es-ES", label: "Castellano", flag: "🇪🇸" },
    { code: "ca-ES", label: "Català", flag: "🌞" },
    { code: "en-US", label: "English", flag: "🇺🇸" },
];

const CATEGORIES = ["Animales", "Objetos", "Acciones", "Colores"];
const TIME_LIMIT = 60; // segundos

// ─── Componente Principal ───────────────────────────────────────────────────

export const VoiceFlow: React.FC<{
    onGameComplete: (result: GameSummary) => void;
}> = ({ onGameComplete }) => {
    const [gamePhase, setGamePhase] = useState<
        "instructions" | "playing" | "finished"
    >("instructions");
    const [currentLang, setCurrentLang] = useState(LANGUAGES[0]);
    const [category, setCategory] = useState("");
    const [words, setWords] = useState<WordEntry[]>([]);
    const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recognitionRef = useRef<any>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const lastWordTimeRef = useRef<number>(0);
    const startTimeRef = useRef<number>(0);

    // ─── Lógica de Reconocimiento de Voz ──────────────────────────────────────

    const initRecognition = useCallback(() => {
        const SpeechRecognition =
            (window as any).SpeechRecognition ||
            (window as any).webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setError("Web Speech API no es compatible con este navegador.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = currentLang.code;

        recognition.onresult = (event: any) => {
            const transcript = event.results[
                event.results.length - 1
            ][0].transcript
                .trim()
                .toLowerCase();
            processNewWord(transcript);
        };

        recognition.onerror = (event: any) => {
            if (event.error === "no-speech") return;
            setError(`Error de reconocimiento: ${event.error}`);
            setIsListening(false);
        };

        recognitionRef.current = recognition;
    }, [currentLang]);

    const processNewWord = (word: string) => {
        const now = Date.now();
        const latency =
            lastWordTimeRef.current === 0
                ? now - startTimeRef.current
                : now - lastWordTimeRef.current;

        setWords((prev) => {
            const isDuplicate = prev.some((w) => w.word === word);
            const newEntry: WordEntry = {
                id: uuidv4(),
                word,
                language: currentLang.code,
                timestamp: now,
                latency: latency,
                isDuplicate,
            };
            return [...prev, newEntry];
        });

        lastWordTimeRef.current = now;
    };

    // ─── Ciclo de Juego ────────────────────────────────────────────────────────

    const startGame = () => {
        const randomCategory =
            CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
        setCategory(randomCategory);
        setWords([]);
        setTimeLeft(TIME_LIMIT);
        setError(null);
        setGamePhase("playing");
        startTimeRef.current = Date.now();
        lastWordTimeRef.current = 0;

        setIsListening(true);
    };

    useEffect(() => {
        if (gamePhase === "playing" && isListening) {
            initRecognition();
            recognitionRef.current?.start();

            timerRef.current = setInterval(() => {
                setTimeLeft((t) => {
                    if (t <= 1) {
                        finishGame();
                        return 0;
                    }
                    return t - 1;
                });
            }, 1000);
        }

        return () => {
            stopListening();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [gamePhase, isListening, initRecognition]);

    const stopListening = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };

    const finishGame = () => {
        stopListening();
        setGamePhase("finished");
        if (timerRef.current) clearInterval(timerRef.current);

        const uniqueWords = words.filter((w) => !w.isDuplicate).length;
        const avgLatency =
            words.length > 0
                ? words.reduce((acc, w) => acc + w.latency, 0) / words.length
                : 0;

        const langBreakdown: Record<string, number> = {};
        words.forEach((w) => {
            langBreakdown[w.language] = (langBreakdown[w.language] || 0) + 1;
        });

        const resultData: GameSummary = {
            gameType: "voiceFluency",
            summary: {
                totalWords: words.length,
                uniqueWords: uniqueWords,
                averageLatency: avgLatency,
                wordsPerMinute: (words.length / TIME_LIMIT) * 60,
            },
            detailedResults: words,
            languageBreakdown: langBreakdown,
        };

        const validated = GameSummarySchema.parse(resultData);
        onGameComplete(validated);
    };

    // ─── Renderizado ────────────────────────────────────────────────────────────

    if (gamePhase === "instructions") {
        return (
            <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold text-text-main font-sans">
                        Fluidez Oral Multilingüe
                    </h2>
                    <p className="text-text-body text-sm font-sans max-w-sm">
                        Deberás decir en voz alta todas las palabras que puedas
                        de la categoría indicada. Puedes cambiar de idioma en
                        cualquier momento.
                    </p>
                </div>

                <div className="flex gap-4 flex-wrap justify-center">
                    <Card className="items-center text-center min-w-44">
                        <Globe className="w-7 h-7 text-brand-primary" />
                        <span className="text-xs text-text-muted uppercase font-sans">
                            Idiomas
                        </span>
                        <div className="flex gap-2 mt-1">
                            {LANGUAGES.map((l) => (
                                <span key={l.code} title={l.label}>
                                    {l.flag}
                                </span>
                            ))}
                        </div>
                    </Card>
                    <Card className="items-center text-center min-w-44">
                        <Timer className="w-7 h-7 text-brand-primary" />
                        <span className="text-xs text-text-muted uppercase font-sans">
                            Tiempo
                        </span>
                        <span className="text-sm font-semibold font-sans">
                            {TIME_LIMIT} segundos
                        </span>
                    </Card>
                </div>

                <Button onClick={startGame} className="px-8 h-11 text-base">
                    Comenzar Test
                </Button>
            </div>
        );
    }

    if (gamePhase === "finished") {
        return (
            <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
                <Trophy className="w-12 h-12 text-brand-primary" />
                <h2 className="text-xl font-bold text-text-main font-sans">
                    ¡Test Finalizado!
                </h2>
                <p className="text-text-muted text-sm font-sans">
                    Resultados enviados correctamente.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 p-4">
            {/* Header */}
            <div className="flex justify-between items-center gap-2">
                <Badge
                    label={`Categoría: ${category}`}
                    variant="blue"
                    className="h-8 px-4 text-sm font-bold"
                />
                <Badge
                    label={`⏱ ${timeLeft}s`}
                    variant={timeLeft < 10 ? "red" : "blue"}
                    className="h-8 px-4 tabular-nums"
                />
            </div>

            {/* Selector de Idioma Activo */}
            <div className="flex justify-center gap-2 my-2">
                {LANGUAGES.map((lang) => (
                    <button
                        key={lang.code}
                        onClick={() => setCurrentLang(lang)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all ${
                            currentLang.code === lang.code
                                ? "border-brand-primary bg-brand-primary/10 text-brand-primary scale-105"
                                : "border-border-line bg-bg-card text-text-muted opacity-60"
                        }`}
                    >
                        <span>{lang.flag}</span>
                        <span className="text-xs font-bold uppercase">
                            {lang.label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Visualizer / Mic Area */}
            <Card
                className={`relative flex flex-col items-center justify-center p-8 border-2 transition-colors ${isListening ? "border-brand-primary bg-brand-primary/5" : "border-state-error/20"}`}
            >
                <div
                    className={`p-6 rounded-full ${isListening ? "bg-brand-primary animate-pulse" : "bg-state-error"} text-white shadow-lg`}
                >
                    {isListening ? (
                        <Mic className="w-10 h-10" />
                    ) : (
                        <MicOff className="w-10 h-10" />
                    )}
                </div>
                <p className="mt-4 text-sm font-semibold font-sans text-text-main">
                    {isListening
                        ? "Escuchando... ¡Habla ahora!"
                        : "Micrófono desactivado"}
                </p>
                {error && (
                    <div className="mt-4 flex items-center gap-2 text-state-error text-xs">
                        <AlertCircle className="w-4 h-4" />
                        <span>{error}</span>
                    </div>
                )}
            </Card>

            {/* Word Cloud / Recent Words */}
            <div className="flex flex-wrap gap-2 justify-center min-h-24 p-4 bg-bg-app rounded-xl border border-border-line">
                {words.length === 0 ? (
                    <span className="text-text-muted text-xs font-sans italic self-center">
                        Las palabras que digas aparecerán aquí...
                    </span>
                ) : (
                    words
                        .map((w, idx) => (
                            <div
                                key={w.id}
                                className={`px-3 py-1 rounded-md text-sm font-medium animate-in fade-in zoom-in duration-300 ${
                                    w.isDuplicate
                                        ? "bg-state-error-subtle text-state-error line-through"
                                        : "bg-white border border-border-line shadow-sm text-text-main"
                                }`}
                            >
                                {w.word}
                            </div>
                        ))
                        .reverse() // Mostrar las últimas primero
                )}
            </div>

            {/* Status Bar */}
            <div className="flex justify-between items-center px-2">
                <span className="text-xs text-text-muted font-sans">
                    Total palabras: <strong>{words.length}</strong>
                </span>
                <Button
                    variant="secondary"
                    onClick={finishGame}
                    className="h-8"
                >
                    Finalizar ahora
                </Button>
            </div>
        </div>
    );
};

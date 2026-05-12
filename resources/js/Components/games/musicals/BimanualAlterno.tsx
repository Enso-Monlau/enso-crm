import React, { useState, useRef, useEffect, useCallback } from "react";
import * as Tone from "tone";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Hand, Music2, Trophy, AlertCircle } from "lucide-react";

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const TapEventSchema = z.object({
    id: z.string().uuid(),
    hand: z.enum(["left", "right"]),
    timestamp: z.number(),
    expectedAt: z.number(),
    deviation: z.number(), // ms off from expected beat
    correct: z.boolean(),
    note: z.string().optional(),
});

const RoundResultSchema = z.object({
    roundId: z.string().uuid(),
    roundIndex: z.number(),
    durationMs: z.number(),
    leftTaps: z.array(TapEventSchema),
    rightTaps: z.array(TapEventSchema),
    leftErrors: z.number(),
    rightErrors: z.number(),
    desyncEvents: z.number(), // moments where one hand was ≥ 2 beats late
    leftAbandonment: z.boolean(), // left hand stopped for >2 beats
    rightAbandonment: z.boolean(),
    adaptationTime: z.number(), // ms until first 3 consecutive correct taps
    overallScore: z.number(), // 0-100
});

const GameSummarySchema = z.object({
    gameType: z.literal("bimanualAlterno"),
    sessionId: z.string().uuid(),
    summary: z.object({
        totalAnswers: z.number(),
        correctAnswers: z.number(),
        accuracy: z.number(),
        averageResponseTime: z.number(),
    }),
    detailedResults: z.array(RoundResultSchema),
    dominantHandBias: z.number(), // -1 left biased, +1 right biased
    fatigueIndex: z.number().nullable(),
    cognitiveOverload: z.boolean(), // if any abandonment detected
});

type TapEvent = z.infer<typeof TapEventSchema>;
type RoundResult = z.infer<typeof RoundResultSchema>;
type GameSummary = z.infer<typeof GameSummarySchema>;

// ─── Game constants ───────────────────────────────────────────────────────────

const TOTAL_ROUNDS = 4;
const ROUND_DURATION = 16_000; // 16 s per round
const BPM = 72;
const BEAT_MS = (60 / BPM) * 1000;
const TOLERANCE_MS = BEAT_MS * 0.35; // ±35 % of a beat

// Left hand: steady rhythm every beat
// Right hand: melody pattern (every 1, 1, 2 beats = quarter, quarter, half)
const RIGHT_PATTERN_BEATS = [1, 1, 2]; // beat multipliers between notes

// Notes for right-hand melody (pentatonic, pleasant)
const MELODY_NOTES = ["C4", "E4", "G4", "A4", "C5", "G4", "E4", "A4"];

// Tone colours
const LEFT_COLOR = "#00519f"; // fp-primary (blue)
const RIGHT_COLOR = "#5d44a6"; // brand-primary (purple)

// ─── Audio helpers ────────────────────────────────────────────────────────────

let synths: { left: Tone.Synth | null; right: Tone.Synth | null } = {
    left: null,
    right: null,
};

function initSynths() {
    if (!synths.left) {
        synths.left = new Tone.Synth({
            oscillator: { type: "triangle" },
            envelope: { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.2 },
        }).toDestination();
        synths.left.volume.value = -6;
    }
    if (!synths.right) {
        synths.right = new Tone.Synth({
            oscillator: { type: "sine" },
            envelope: { attack: 0.02, decay: 0.15, sustain: 0.4, release: 0.3 },
        }).toDestination();
        synths.right.volume.value = -4;
    }
}

function playTone(hand: "left" | "right", note = "C3") {
    try {
        const s = hand === "left" ? synths.left : synths.right;
        s?.triggerAttackRelease(note, "16n");
    } catch (_) {}
}

// ─── Beat schedule helpers ────────────────────────────────────────────────────

interface ExpectedBeat {
    hand: "left" | "right";
    timestamp: number; // absolute ms since round start
    note: string;
}

function buildExpectedBeats(
    roundStartMs: number,
    durationMs: number,
): ExpectedBeat[] {
    const beats: ExpectedBeat[] = [];
    let t = 0;

    // Left: every beat
    while (t < durationMs) {
        beats.push({ hand: "left", timestamp: t, note: "C3" });
        t += BEAT_MS;
    }

    // Right: pattern repeating
    let rt = 0;
    let patIdx = 0;
    let melIdx = 0;
    while (rt < durationMs) {
        beats.push({
            hand: "right",
            timestamp: rt,
            note: MELODY_NOTES[melIdx % MELODY_NOTES.length],
        });
        rt +=
            RIGHT_PATTERN_BEATS[patIdx % RIGHT_PATTERN_BEATS.length] * BEAT_MS;
        patIdx = (patIdx + 1) % RIGHT_PATTERN_BEATS.length;
        melIdx++;
    }

    return beats.sort((a, b) => a.timestamp - b.timestamp);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface BimanualAlternoProps {
    onGameComplete: (result: GameSummary) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const BimanualAlterno: React.FC<BimanualAlternoProps> = ({
    onGameComplete,
}) => {
    const [gamePhase, setGamePhase] = useState<
        "instructions" | "playing" | "between" | "finished"
    >("instructions");
    const [roundIndex, setRoundIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(ROUND_DURATION / 1000);
    const [leftPulse, setLeftPulse] = useState(false);
    const [rightPulse, setRightPulse] = useState(false);
    const [results, setResults] = useState<RoundResult[]>([]);

    // Metronome visual tick state
    const [metronome, setMetronome] = useState(false);
    const [currentBeat, setCurrentBeat] = useState(0);

    // Tap log for current round
    const leftTapsRef = useRef<TapEvent[]>([]);
    const rightTapsRef = useRef<TapEvent[]>([]);
    const expectedRef = useRef<ExpectedBeat[]>([]);
    const roundStartRef = useRef<number>(0);
    const resultsRef = useRef<RoundResult[]>([]);
    const roundIndexRef = useRef(0);
    const melNoteRef = useRef(0); // which melody note for right hand

    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const metroRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        resultsRef.current = results;
    }, [results]);
    useEffect(() => {
        roundIndexRef.current = roundIndex;
    }, [roundIndex]);

    useEffect(
        () => () => {
            stopAll();
        },
        [],
    );

    // ── Helpers ───────────────────────────────────────────────────────────────

    const stopAll = () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (metroRef.current) {
            clearInterval(metroRef.current);
            metroRef.current = null;
        }
    };

    // ── Round logic ───────────────────────────────────────────────────────────

    const startRound = useCallback(async (idx: number) => {
        await Tone.start();
        initSynths();

        leftTapsRef.current = [];
        rightTapsRef.current = [];
        melNoteRef.current = 0;
        roundStartRef.current = Date.now();

        const expected = buildExpectedBeats(
            roundStartRef.current,
            ROUND_DURATION,
        );
        expectedRef.current = expected;

        let beat = 0;
        setCurrentBeat(0);

        // Metronome: fires every BEAT_MS — plays left-hand guide sound + visual tick
        metroRef.current = setInterval(() => {
            beat++;
            setCurrentBeat(beat);
            setMetronome((v) => !v);
            // Play subtle metronome click so student can follow
            try {
                synths.left?.triggerAttackRelease("C3", "32n");
            } catch (_) {}
        }, BEAT_MS);

        // Countdown timer
        let remaining = ROUND_DURATION / 1000;
        setTimeLeft(remaining);
        timerRef.current = setInterval(() => {
            remaining--;
            setTimeLeft(remaining);
            if (remaining <= 0) {
                stopAll();
                finishRound(idx);
            }
        }, 1000);
    }, []); // eslint-disable-line

    const finishRound = useCallback((idx: number) => {
        stopAll();

        const elapsed = Date.now() - roundStartRef.current;
        const leftTaps = leftTapsRef.current;
        const rightTaps = rightTapsRef.current;

        // Errors: taps with |deviation| > TOLERANCE_MS
        const leftErrors = leftTaps.filter((t) => !t.correct).length;
        const rightErrors = rightTaps.filter((t) => !t.correct).length;

        // Desync: expected beats where BOTH hands had errors simultaneously
        const expectedLeft = expectedRef.current.filter(
            (b) => b.hand === "left",
        );
        const expectedRight = expectedRef.current.filter(
            (b) => b.hand === "right",
        );

        let desync = 0;
        // Simple desync heuristic: check windows where right-hand was ≥2 beats late
        for (let i = 0; i < expectedRight.length - 1; i++) {
            const windowStart = expectedRight[i].timestamp;
            const windowEnd = expectedRight[i + 1].timestamp;
            const rightInWindow = rightTaps.filter(
                (t) => t.expectedAt >= windowStart && t.expectedAt < windowEnd,
            );
            if (rightInWindow.length === 0) desync++;
        }

        // Abandonment: >2 consecutive missed beats (no tap within tolerance)
        const checkAbandonment = (
            taps: TapEvent[],
            expected: ExpectedBeat[],
        ): boolean => {
            let consecutive = 0;
            for (const beat of expected) {
                const hit = taps.find(
                    (t) =>
                        Math.abs(t.timestamp - beat.timestamp) <
                        TOLERANCE_MS * 1.5,
                );
                if (!hit) {
                    consecutive++;
                    if (consecutive >= 3) return true;
                } else consecutive = 0;
            }
            return false;
        };
        const leftAbandonment = checkAbandonment(leftTaps, expectedLeft);
        const rightAbandonment = checkAbandonment(rightTaps, expectedRight);

        // Adaptation time: first 3 consecutive correct taps
        const allTaps = [...leftTaps, ...rightTaps].sort(
            (a, b) => a.timestamp - b.timestamp,
        );
        let adaptationTime = elapsed;
        let streak = 0;
        for (const tap of allTaps) {
            if (tap.correct) {
                streak++;
                if (streak >= 3) {
                    adaptationTime = tap.timestamp;
                    break;
                }
            } else streak = 0;
        }

        const totalTaps = leftTaps.length + rightTaps.length;
        const correctTaps =
            leftTaps.filter((t) => t.correct).length +
            rightTaps.filter((t) => t.correct).length;
        const overallScore =
            totalTaps > 0 ? Math.round((correctTaps / totalTaps) * 100) : 0;

        const result = RoundResultSchema.parse({
            roundId: uuidv4(),
            roundIndex: idx,
            durationMs: elapsed,
            leftTaps,
            rightTaps,
            leftErrors,
            rightErrors,
            desyncEvents: desync,
            leftAbandonment,
            rightAbandonment,
            adaptationTime,
            overallScore,
        });

        const updated = [...resultsRef.current, result];
        setResults(updated);
        resultsRef.current = updated;

        if (idx + 1 >= TOTAL_ROUNDS) {
            buildAndEmitSummary(updated);
        } else {
            setGamePhase("between");
        }
    }, []); // eslint-disable-line

    const buildAndEmitSummary = (finalResults: RoundResult[]) => {
        setGamePhase("finished");

        const allLeft = finalResults.flatMap((r) => r.leftTaps);
        const allRight = finalResults.flatMap((r) => r.rightTaps);
        const totalTaps = allLeft.length + allRight.length;
        const correctTaps =
            allLeft.filter((t) => t.correct).length +
            allRight.filter((t) => t.correct).length;

        const avgRT =
            totalTaps > 0
                ? (allLeft.reduce((a, t) => a + Math.abs(t.deviation), 0) +
                      allRight.reduce((a, t) => a + Math.abs(t.deviation), 0)) /
                  totalTaps
                : 0;

        // Bias: positive = more right errors (neglects right), negative = neglects left
        const leftErrTotal = finalResults.reduce((a, r) => a + r.leftErrors, 0);
        const rightErrTotal = finalResults.reduce(
            (a, r) => a + r.rightErrors,
            0,
        );
        const total = leftErrTotal + rightErrTotal || 1;
        const dominantBias = (rightErrTotal - leftErrTotal) / total;

        // Fatigue: compare score of first 2 rounds vs last 2
        const scores = finalResults.map((r) => r.overallScore);
        const fatigueIndex =
            scores.length >= 4
                ? scores.slice(0, 2).reduce((a, b) => a + b, 0) / 2 -
                  scores.slice(-2).reduce((a, b) => a + b, 0) / 2
                : null;

        const cognitiveOverload = finalResults.some(
            (r) => r.leftAbandonment || r.rightAbandonment,
        );

        const summary = GameSummarySchema.parse({
            gameType: "bimanualAlterno",
            sessionId: uuidv4(),
            summary: {
                totalAnswers: totalTaps,
                correctAnswers: correctTaps,
                accuracy: totalTaps > 0 ? correctTaps / totalTaps : 0,
                averageResponseTime: avgRT,
            },
            detailedResults: finalResults,
            dominantHandBias: dominantBias,
            fatigueIndex,
            cognitiveOverload,
        });

        onGameComplete(summary);
    };

    // ── Tap handlers ──────────────────────────────────────────────────────────

    const handleTap = useCallback(
        (hand: "left" | "right") => {
            if (gamePhase !== "playing") return;

            const now = Date.now() - roundStartRef.current;
            const expected = expectedRef.current.filter((b) => b.hand === hand);

            // Find closest expected beat
            let closest: ExpectedBeat | null = null;
            let minDist = Infinity;
            for (const beat of expected) {
                const d = Math.abs(beat.timestamp - now);
                if (d < minDist) {
                    minDist = d;
                    closest = beat;
                }
            }

            const deviation = closest ? now - closest.timestamp : 9999;
            const correct = Math.abs(deviation) <= TOLERANCE_MS;
            const note =
                hand === "right"
                    ? MELODY_NOTES[melNoteRef.current % MELODY_NOTES.length]
                    : "C3";

            if (hand === "right" && correct) melNoteRef.current++;

            const tapEvent = TapEventSchema.parse({
                id: uuidv4(),
                hand,
                timestamp: now,
                expectedAt: closest?.timestamp ?? now,
                deviation,
                correct,
                note,
            });

            playTone(hand, note);

            if (hand === "left") {
                leftTapsRef.current.push(tapEvent);
                setLeftPulse(true);
                setTimeout(() => setLeftPulse(false), 120);
            } else {
                rightTapsRef.current.push(tapEvent);
                setRightPulse(true);
                setTimeout(() => setRightPulse(false), 120);
            }
        },
        [gamePhase],
    );

    // Keyboard support
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat) return;
            if (e.key === "ArrowLeft" || e.key === "f" || e.key === "F")
                handleTap("left");
            if (e.key === "ArrowRight" || e.key === "j" || e.key === "J")
                handleTap("right");
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [handleTap]);

    // ── Derived ───────────────────────────────────────────────────────────────

    const timerVariant =
        timeLeft <= 3 ? "red" : timeLeft <= 6 ? "yellow" : "blue";
    const progressPct = (roundIndex / TOTAL_ROUNDS) * 100;
    const roundCfg = {
        difficulty:
            roundIndex < 2 ? "Básico" : roundIndex < 3 ? "Medio" : "Avanzado",
    };

    // Compute live accuracy for display during round
    const liveLeftCorrect = leftTapsRef.current.filter((t) => t.correct).length;
    const liveRightCorrect = rightTapsRef.current.filter(
        (t) => t.correct,
    ).length;
    const liveLeftTotal = leftTapsRef.current.length;
    const liveRightTotal = rightTapsRef.current.length;

    // ─── RENDER: Instructions ─────────────────────────────────────────────────

    if (gamePhase === "instructions") {
        return (
            <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold text-text-main font-sans">
                        Coordinación Bimanual
                    </h2>
                    <p className="text-text-body text-sm font-sans max-w-sm">
                        Mantén dos patrones simultáneos: un ritmo constante con
                        la mano izquierda y una melodía con la mano derecha.
                    </p>
                </div>

                <div className="flex gap-3 flex-wrap justify-center w-full max-w-sm">
                    <Card className="flex-1 items-center text-center min-w-36">
                        <div
                            className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ background: LEFT_COLOR + "22" }}
                        >
                            <Hand
                                className="w-4 h-4"
                                style={{ color: LEFT_COLOR }}
                            />
                        </div>
                        <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
                            Mano izquierda
                        </span>
                        <span
                            className="text-sm font-semibold font-sans"
                            style={{ color: LEFT_COLOR }}
                        >
                            Ritmo constante — cada pulso
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            Tecla ← o F
                        </span>
                    </Card>
                    <Card className="flex-1 items-center text-center min-w-36">
                        <div
                            className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{ background: RIGHT_COLOR + "22" }}
                        >
                            <Music2
                                className="w-4 h-4"
                                style={{ color: RIGHT_COLOR }}
                            />
                        </div>
                        <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
                            Mano derecha
                        </span>
                        <span
                            className="text-sm font-semibold font-sans"
                            style={{ color: RIGHT_COLOR }}
                        >
                            Melodía — patrón 1-1-2 tiempos
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            Tecla → o J
                        </span>
                    </Card>
                </div>

                <div className="flex items-start gap-2.5 bg-bg-app border border-border-line rounded-md px-4 py-3 max-w-md text-sm text-text-body font-sans">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-state-warning" />
                    <span>
                        El metrónomo te guía con un pulso visual y sonoro.{" "}
                        <strong>No abandones ninguna mano</strong>. El sistema
                        detecta si una mano deja de tocar.
                    </span>
                </div>

                <Button
                    onClick={async () => {
                        await Tone.start();
                        setGamePhase("playing");
                        setRoundIndex(0);
                        roundIndexRef.current = 0;
                        setTimeout(() => startRound(0), 100);
                    }}
                    className="px-8 h-11 text-base"
                >
                    Comenzar
                </Button>
            </div>
        );
    }

    // ─── RENDER: Between rounds ───────────────────────────────────────────────

    if (gamePhase === "between") {
        const lastResult = results[results.length - 1];
        return (
            <div className="flex flex-col items-center justify-center gap-6 min-h-96 p-6">
                <h2 className="text-lg font-bold text-text-main font-sans">
                    Ronda {roundIndex + 1} completada
                </h2>

                <div className="flex gap-3 w-full max-w-xs">
                    <Card className="flex-1 items-center text-center">
                        <span className="text-xs text-text-muted font-sans">
                            Mano izquierda
                        </span>
                        <span
                            className="text-2xl font-bold font-sans"
                            style={{ color: LEFT_COLOR }}
                        >
                            {lastResult
                                ? lastResult.leftTaps.filter((t) => t.correct)
                                      .length
                                : 0}
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            aciertos
                        </span>
                    </Card>
                    <Card className="flex-1 items-center text-center">
                        <span className="text-xs text-text-muted font-sans">
                            Mano derecha
                        </span>
                        <span
                            className="text-2xl font-bold font-sans"
                            style={{ color: RIGHT_COLOR }}
                        >
                            {lastResult
                                ? lastResult.rightTaps.filter((t) => t.correct)
                                      .length
                                : 0}
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            aciertos
                        </span>
                    </Card>
                </div>

                {lastResult?.leftAbandonment || lastResult?.rightAbandonment ? (
                    <div className="flex items-center gap-2 bg-state-warning-subtle border border-state-warning/30 rounded-md px-4 py-2.5 text-sm text-state-warning font-sans">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        ¡Detectada pérdida de control en una mano!
                    </div>
                ) : null}

                <Button
                    onClick={() => {
                        const next = roundIndex + 1;
                        setRoundIndex(next);
                        roundIndexRef.current = next;
                        setGamePhase("playing");
                        setTimeout(() => startRound(next), 100);
                    }}
                    className="px-8 h-11"
                >
                    Ronda {roundIndex + 2} →
                </Button>
            </div>
        );
    }

    // ─── RENDER: Finished ─────────────────────────────────────────────────────

    if (gamePhase === "finished") {
        return (
            <div className="flex flex-col items-center justify-center gap-4 min-h-96 p-6">
                <Trophy className="w-12 h-12 text-brand-primary" />
                <h2 className="text-xl font-bold text-text-main font-sans">
                    ¡Prueba completada!
                </h2>
                <p className="text-text-muted text-sm font-sans">
                    Procesando resultados…
                </p>
            </div>
        );
    }

    // ─── RENDER: Playing ──────────────────────────────────────────────────────

    return (
        <div className="flex flex-col gap-3 p-4 select-none">
            {/* Header */}
            <div className="flex justify-between items-center flex-wrap gap-2">
                <Badge
                    label={`🎵 Ronda ${roundIndex + 1} / ${TOTAL_ROUNDS}`}
                    variant="blue"
                    withDot={false}
                    className="h-7 px-3 text-sm font-semibold"
                />
                <div className="flex items-center gap-2">
                    <Badge
                        label={roundCfg.difficulty}
                        variant={
                            roundIndex < 2
                                ? "green"
                                : roundIndex < 3
                                  ? "yellow"
                                  : "red"
                        }
                        withDot={false}
                        className="h-7 px-3 text-sm"
                    />
                    <Badge
                        label={`⏱ ${timeLeft}s`}
                        variant={timerVariant}
                        withDot={false}
                        className="h-7 px-3 text-sm font-semibold tabular-nums"
                    />
                </div>
            </div>

            {/* Timer bar */}
            <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full transition-all duration-1000 ease-linear"
                    style={{
                        width: `${(timeLeft / (ROUND_DURATION / 1000)) * 100}%`,
                        backgroundColor:
                            timeLeft <= 3
                                ? "#dc2626"
                                : timeLeft <= 6
                                  ? "#d97706"
                                  : LEFT_COLOR,
                    }}
                />
            </div>

            {/* Metronome visual */}
            <div className="flex items-center justify-center gap-3 py-1">
                <span className="text-xs text-text-muted font-sans">
                    Pulso:
                </span>
                <div className="flex gap-1.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div
                            key={i}
                            className="w-3 h-3 rounded-full transition-all duration-75"
                            style={{
                                backgroundColor:
                                    currentBeat % 4 === i
                                        ? LEFT_COLOR
                                        : "#e5e7eb",
                                transform:
                                    currentBeat % 4 === i
                                        ? "scale(1.3)"
                                        : "scale(1)",
                            }}
                        />
                    ))}
                </div>
                <span className="text-xs text-text-muted font-sans tabular-nums">
                    {BPM} BPM
                </span>
            </div>

            {/* Live accuracy strip */}
            <div className="flex gap-3">
                <div className="flex-1 bg-bg-app rounded-md px-3 py-2 flex items-center justify-between border border-border-line">
                    <span
                        className="text-xs font-medium font-sans"
                        style={{ color: LEFT_COLOR }}
                    >
                        ← Izquierda
                    </span>
                    <span
                        className="text-sm font-bold tabular-nums font-sans"
                        style={{ color: LEFT_COLOR }}
                    >
                        {liveLeftTotal > 0
                            ? Math.round(
                                  (liveLeftCorrect / liveLeftTotal) * 100,
                              )
                            : "—"}
                        %
                    </span>
                </div>
                <div className="flex-1 bg-bg-app rounded-md px-3 py-2 flex items-center justify-between border border-border-line">
                    <span
                        className="text-xs font-medium font-sans"
                        style={{ color: RIGHT_COLOR }}
                    >
                        Derecha →
                    </span>
                    <span
                        className="text-sm font-bold tabular-nums font-sans"
                        style={{ color: RIGHT_COLOR }}
                    >
                        {liveRightTotal > 0
                            ? Math.round(
                                  (liveRightCorrect / liveRightTotal) * 100,
                              )
                            : "—"}
                        %
                    </span>
                </div>
            </div>

            {/* Tap buttons ──────────────────────────────────────────────────────── */}
            <div className="flex gap-3 mt-1">
                {/* LEFT */}
                <button
                    onPointerDown={(e) => {
                        e.preventDefault();
                        handleTap("left");
                    }}
                    className="flex-1 rounded-xl flex flex-col items-center justify-center gap-3 py-8 border-2 transition-all duration-75 active:scale-95 focus:outline-none cursor-pointer"
                    style={{
                        backgroundColor: leftPulse
                            ? LEFT_COLOR + "22"
                            : "#f9fafb",
                        borderColor: leftPulse ? LEFT_COLOR : "#e5e7eb",
                        transform: leftPulse ? "scale(0.96)" : "scale(1)",
                        boxShadow: leftPulse
                            ? `0 0 0 4px ${LEFT_COLOR}33`
                            : "none",
                    }}
                >
                    <Hand
                        className="w-10 h-10"
                        style={{ color: LEFT_COLOR, transform: "scaleX(-1)" }}
                    />
                    <div className="text-center">
                        <p
                            className="text-sm font-bold font-sans"
                            style={{ color: LEFT_COLOR }}
                        >
                            Izquierda
                        </p>
                        <p className="text-xs text-text-muted font-sans">
                            ← o F
                        </p>
                    </div>
                    <div
                        className="w-12 h-1 rounded-full transition-all duration-75"
                        style={{
                            backgroundColor: leftPulse ? LEFT_COLOR : "#e5e7eb",
                        }}
                    />
                </button>

                {/* RIGHT */}
                <button
                    onPointerDown={(e) => {
                        e.preventDefault();
                        handleTap("right");
                    }}
                    className="flex-1 rounded-xl flex flex-col items-center justify-center gap-3 py-8 border-2 transition-all duration-75 active:scale-95 focus:outline-none cursor-pointer"
                    style={{
                        backgroundColor: rightPulse
                            ? RIGHT_COLOR + "22"
                            : "#f9fafb",
                        borderColor: rightPulse ? RIGHT_COLOR : "#e5e7eb",
                        transform: rightPulse ? "scale(0.96)" : "scale(1)",
                        boxShadow: rightPulse
                            ? `0 0 0 4px ${RIGHT_COLOR}33`
                            : "none",
                    }}
                >
                    <Music2
                        className="w-10 h-10"
                        style={{ color: RIGHT_COLOR }}
                    />
                    <div className="text-center">
                        <p
                            className="text-sm font-bold font-sans"
                            style={{ color: RIGHT_COLOR }}
                        >
                            Derecha
                        </p>
                        <p className="text-xs text-text-muted font-sans">
                            → o J
                        </p>
                    </div>
                    <div
                        className="w-12 h-1 rounded-full transition-all duration-75"
                        style={{
                            backgroundColor: rightPulse
                                ? RIGHT_COLOR
                                : "#e5e7eb",
                        }}
                    />
                </button>
            </div>

            {/* Pattern reminder */}
            <div className="flex gap-3 text-xs text-text-muted font-sans">
                <div className="flex-1 flex items-center gap-1.5 bg-bg-app rounded-md px-2.5 py-1.5 border border-border-line">
                    <div className="flex gap-0.5">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div
                                key={i}
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: LEFT_COLOR + "cc" }}
                            />
                        ))}
                    </div>
                    <span>cada pulso</span>
                </div>
                <div className="flex-1 flex items-center gap-1.5 bg-bg-app rounded-md px-2.5 py-1.5 border border-border-line">
                    <div className="flex items-center gap-0.5">
                        <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: RIGHT_COLOR + "cc" }}
                        />
                        <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: RIGHT_COLOR + "cc" }}
                        />
                        <div
                            className="w-4 h-2 rounded-full"
                            style={{ backgroundColor: RIGHT_COLOR + "cc" }}
                        />
                    </div>
                    <span>1 – 1 – 2</span>
                </div>
            </div>

            {/* Progress */}
            <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
                <div
                    className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progressPct}%` }}
                />
            </div>
        </div>
    );
};

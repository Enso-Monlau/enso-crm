import React, { useState, useRef, useEffect, useCallback } from "react";
import * as Tone from "tone";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Badge } from "../../ui/Badge";
import { Zap, ShieldOff, Trophy, Volume2, VolumeX, Check, X, AlertTriangle, MoreHorizontal } from "lucide-react";

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const StimulusTypeSchema = z.enum(["go", "nogo"]);

const TrialResultSchema = z.object({
    trialId: z.string().uuid(),
    trialIndex: z.number().int().nonnegative(),
    stimulusType: StimulusTypeSchema,
    responded: z.boolean(),
    responseTimeMs: z.number().nullable(), // null if no response
    correct: z.boolean(),
    errorType: z.enum(["commission", "omission", "none"]),
    // commission  = responded on NOGO (impulsive)
    // omission    = did not respond on GO
    stimulusNote: z.string(),
    blockIndex: z.number().int(),
});

const BlockSummarySchema = z.object({
    blockId: z.string().uuid(),
    blockIndex: z.number().int(),
    trials: z.array(TrialResultSchema),
    commissionErrors: z.number().int(), // false alarms (impulsive)
    omissionErrors: z.number().int(), // misses
    avgGoRT: z.number().nullable(),
    rtVariability: z.number().nullable(), // std dev of correct-GO RTs
    inhibitionRate: z.number(), // correct NOGOs / total NOGOs
});

const GameSummarySchema = z.object({
    gameType: z.literal("auditoryGoNoGo"),
    sessionId: z.string().uuid(),
    summary: z.object({
        totalAnswers: z.number(),
        correctAnswers: z.number(),
        accuracy: z.number(),
        averageResponseTime: z.number(),
    }),
    blocks: z.array(BlockSummarySchema),
    totalCommissions: z.number().int(),
    totalOmissions: z.number().int(),
    impulsivityIndex: z.number(), // commissions / total NOGO trials
    sustainedAttention: z.number(), // omissions / total GO trials (lower = better)
    rtVariabilityGlobal: z.number().nullable(),
    fatigueIndex: z.number().nullable(), // RT drift across blocks
});

type TrialResult = z.infer<typeof TrialResultSchema>;
type BlockSummary = z.infer<typeof BlockSummarySchema>;
type GameSummary = z.infer<typeof GameSummarySchema>;
type StimulusType = z.infer<typeof StimulusTypeSchema>;

// ─── Game configuration ───────────────────────────────────────────────────────

const BLOCKS = 3;
const TRIALS_PER_BLOCK = 20;
const NOGO_RATIO = 0.25; // 25 % of trials are NOGO
const RESPONSE_WINDOW = 900; // ms to respond after stimulus
const ISI_MIN = 800; // inter-stimulus interval min ms
const ISI_MAX = 1400; // inter-stimulus interval max ms

// GO notes  – pleasant, varied tones
const GO_NOTES = ["C4", "E4", "G4", "A4", "D4", "F4"] as const;
// NOGO note – a harsh buzzer/bell sound (fixed)
const NOGO_NOTE = "C2" as const;

// Colours following app.css tokens
const GO_COLOR = "#35ac59"; // eso-primary (green)
const NOGO_COLOR = "#dc2626"; // state-error  (red)
const IDLE_COLOR = "#e5e7eb"; // border-line

// ─── Audio helpers ────────────────────────────────────────────────────────────

let goSynth: Tone.Synth | null = null;
let nogoSynth: Tone.Synth | null = null;

function initSynths() {
    if (!goSynth) {
        goSynth = new Tone.Synth({
            oscillator: { type: "sine" },
            envelope: {
                attack: 0.01,
                decay: 0.08,
                sustain: 0.5,
                release: 0.25,
            },
        }).toDestination();
        goSynth.volume.value = -4;
    }
    if (!nogoSynth) {
        nogoSynth = new Tone.Synth({
            oscillator: { type: "sawtooth" },
            envelope: { attack: 0.005, decay: 0.3, sustain: 0.0, release: 0.1 },
        }).toDestination();
        nogoSynth.volume.value = -2;
    }
}

function playGo(note: string) {
    try {
        goSynth?.triggerAttackRelease(note, "8n");
    } catch (_) {}
}
function playNogo() {
    try {
        nogoSynth?.triggerAttackRelease(NOGO_NOTE, "4n");
    } catch (_) {}
}
function playHit() {
    try {
        goSynth?.triggerAttackRelease("G5", "32n");
    } catch (_) {}
}
function playMiss() {
    try {
        nogoSynth?.triggerAttackRelease("A1", "16n");
    } catch (_) {}
}

// ─── Trial sequence generator ─────────────────────────────────────────────────

function buildTrialSequence(block: number): StimulusType[] {
    const total = TRIALS_PER_BLOCK;
    const nogoN = Math.round(total * NOGO_RATIO);
    const seq: StimulusType[] = [
        ...Array(nogoN).fill("nogo" as StimulusType),
        ...Array(total - nogoN).fill("go" as StimulusType),
    ];
    // Shuffle but avoid >2 consecutive NOGOs
    for (let i = seq.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [seq[i], seq[j]] = [seq[j], seq[i]];
    }
    // Fix consecutive NOGO clusters
    for (let i = 1; i < seq.length - 1; i++) {
        if (seq[i - 1] === "nogo" && seq[i] === "nogo") {
            // Find a GO to swap with
            for (let k = i + 1; k < seq.length; k++) {
                if (seq[k] === "go") {
                    [seq[i], seq[k]] = [seq[k], seq[i]];
                    break;
                }
            }
        }
    }
    return seq;
}

function pickGoNote(): string {
    return GO_NOTES[Math.floor(Math.random() * GO_NOTES.length)];
}

function stdDev(arr: number[]): number {
    if (arr.length < 2) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuditoryGoNoGoProps {
    onGameComplete: (result: GameSummary) => void;
}

type Phase =
    | "instructions"
    | "countdown"
    | "playing"
    | "block_end"
    | "finished";
type StimulusState = "idle" | "go" | "nogo" | "hit" | "commission" | "omission";

// ─── Component ────────────────────────────────────────────────────────────────

export const AuditoryGoNoGo: React.FC<AuditoryGoNoGoProps> = ({
    onGameComplete,
}) => {
    const [phase, setPhase] = useState<Phase>("instructions");
    const [blockIndex, setBlockIndex] = useState(0);
    const [trialIndex, setTrialIndex] = useState(0);
    const [stimState, setStimState] = useState<StimulusState>("idle");
    const [countdown, setCountdown] = useState(3);
    const [blocks, setBlocks] = useState<BlockSummary[]>([]);

    // live stats
    const [liveCorrect, setLiveCorrect] = useState(0);
    const [liveCommissions, setLiveCommissions] = useState(0);

    // Current trial tracking
    const trialResultsRef = useRef<TrialResult[]>([]);
    const stimShownAtRef = useRef<number>(0);
    const currentSeqRef = useRef<StimulusType[]>([]);
    const currentNoteRef = useRef<string>("C4");
    const respondedRef = useRef(false);
    const blockIndexRef = useRef(0);
    const trialIndexRef = useRef(0);
    const blocksRef = useRef<BlockSummary[]>([]);

    const responseWindowRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );
    const nextTrialRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        blockIndexRef.current = blockIndex;
    }, [blockIndex]);
    useEffect(() => {
        trialIndexRef.current = trialIndex;
    }, [trialIndex]);
    useEffect(() => {
        blocksRef.current = blocks;
    }, [blocks]);

    useEffect(() => () => clearAllTimers(), []);

    // ── Helpers ───────────────────────────────────────────────────────────────

    const clearAllTimers = () => {
        if (responseWindowRef.current) clearTimeout(responseWindowRef.current);
        if (nextTrialRef.current) clearTimeout(nextTrialRef.current);
    };

    // ── Block summary builder ─────────────────────────────────────────────────

    const buildBlockSummary = (
        bIdx: number,
        trials: TrialResult[],
    ): BlockSummary => {
        const commissions = trials.filter(
            (t) => t.errorType === "commission",
        ).length;
        const omissions = trials.filter(
            (t) => t.errorType === "omission",
        ).length;
        const goRTs = trials
            .filter(
                (t) =>
                    t.stimulusType === "go" &&
                    t.correct &&
                    t.responseTimeMs !== null,
            )
            .map((t) => t.responseTimeMs as number);
        const avgGoRT = goRTs.length
            ? goRTs.reduce((a, b) => a + b, 0) / goRTs.length
            : null;
        const rtVariability = goRTs.length >= 2 ? stdDev(goRTs) : null;
        const nogoTrials = trials.filter((t) => t.stimulusType === "nogo");
        const correctNogos = nogoTrials.filter((t) => t.correct).length;
        const inhibitionRate = nogoTrials.length
            ? correctNogos / nogoTrials.length
            : 1;

        return BlockSummarySchema.parse({
            blockId: uuidv4(),
            blockIndex: bIdx,
            trials,
            commissionErrors: commissions,
            omissionErrors: omissions,
            avgGoRT,
            rtVariability,
            inhibitionRate,
        });
    };

    // ── Trial logic ───────────────────────────────────────────────────────────

    const runTrial = useCallback((bIdx: number, tIdx: number) => {
        clearAllTimers();
        if (tIdx >= TRIALS_PER_BLOCK) return;

        respondedRef.current = false;
        const stimType = currentSeqRef.current[tIdx];
        const note = stimType === "go" ? pickGoNote() : NOGO_NOTE;
        currentNoteRef.current = note;

        // Show & play stimulus
        setStimState(stimType === "go" ? "go" : "nogo");
        setTrialIndex(tIdx);
        trialIndexRef.current = tIdx;
        stimShownAtRef.current = Date.now();

        if (stimType === "go") playGo(note);
        else playNogo();

        // Response window ends → evaluate
        responseWindowRef.current = setTimeout(() => {
            if (!respondedRef.current) {
                // No response
                evaluateResponse(bIdx, tIdx, stimType, false, null, note);
            }
        }, RESPONSE_WINDOW);
    }, []); // eslint-disable-line

    const evaluateResponse = useCallback(
        (
            bIdx: number,
            tIdx: number,
            stimType: StimulusType,
            responded: boolean,
            rtMs: number | null,
            note: string,
        ) => {
            clearAllTimers();

            const correct = stimType === "go" ? responded : !responded;
            const errorType = !correct
                ? stimType === "nogo"
                    ? "commission"
                    : "omission"
                : "none";

            if (correct && responded) {
                playHit();
                setStimState("hit");
            } else if (!correct && responded) {
                playMiss();
                setStimState("commission");
            } else if (!correct && !responded) {
                playMiss();
                setStimState("omission");
            } else {
                setStimState("idle");
            }

            const trial = TrialResultSchema.parse({
                trialId: uuidv4(),
                trialIndex: tIdx,
                stimulusType: stimType,
                responded,
                responseTimeMs: rtMs,
                correct,
                errorType,
                stimulusNote: note,
                blockIndex: bIdx,
            });

            trialResultsRef.current.push(trial);

            setLiveCorrect((prev) => prev + (correct ? 1 : 0));
            setLiveCommissions(
                (prev) => prev + (errorType === "commission" ? 1 : 0),
            );

            // Schedule next trial or end block
            const isi = ISI_MIN + Math.random() * (ISI_MAX - ISI_MIN);
            nextTrialRef.current = setTimeout(() => {
                const nextTIdx = tIdx + 1;
                if (nextTIdx >= TRIALS_PER_BLOCK) {
                    endBlock(bIdx);
                } else {
                    setStimState("idle");
                    nextTrialRef.current = setTimeout(
                        () => runTrial(bIdx, nextTIdx),
                        150,
                    );
                }
            }, isi * 0.55);
        },
        [],
    ); // eslint-disable-line

    // ── User response ─────────────────────────────────────────────────────────

    const handleResponse = useCallback(() => {
        if (phase !== "playing" || respondedRef.current) return;
        respondedRef.current = true;

        const rt = Date.now() - stimShownAtRef.current;
        const tIdx = trialIndexRef.current;
        const bIdx = blockIndexRef.current;
        const stimType = currentSeqRef.current[tIdx];
        const note = currentNoteRef.current;

        clearAllTimers();
        evaluateResponse(bIdx, tIdx, stimType, true, rt, note);
    }, [phase, evaluateResponse]);

    // Keyboard
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat) return;
            if (e.key === " " || e.key === "Enter") handleResponse();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [handleResponse]);

    // ── Block flow ────────────────────────────────────────────────────────────

    const endBlock = useCallback((bIdx: number) => {
        clearAllTimers();
        setStimState("idle");

        const summary = buildBlockSummary(bIdx, [...trialResultsRef.current]);
        const updatedBlocks = [...blocksRef.current, summary];
        setBlocks(updatedBlocks);
        blocksRef.current = updatedBlocks;

        if (bIdx + 1 >= BLOCKS) {
            finishGame(updatedBlocks);
        } else {
            setPhase("block_end");
        }
    }, []); // eslint-disable-line

    const startBlock = useCallback(
        async (bIdx: number) => {
            await Tone.start();
            initSynths();

            trialResultsRef.current = [];
            currentSeqRef.current = buildTrialSequence(bIdx);
            setBlockIndex(bIdx);
            blockIndexRef.current = bIdx;
            setTrialIndex(0);
            setLiveCorrect(0);
            setLiveCommissions(0);
            setPhase("playing");

            // Short countdown within block
            let cd = 3;
            setCountdown(cd);
            setPhase("countdown");

            const cdInterval = setInterval(() => {
                cd--;
                setCountdown(cd);
                if (cd <= 0) {
                    clearInterval(cdInterval);
                    setPhase("playing");
                    setTimeout(() => runTrial(bIdx, 0), 400);
                }
            }, 800);
        },
        [runTrial],
    );

    const finishGame = (finalBlocks: BlockSummary[]) => {
        clearAllTimers();
        setPhase("finished");

        const allTrials = finalBlocks.flatMap((b) => b.trials);
        const goTrials = allTrials.filter((t) => t.stimulusType === "go");
        const nogoTrials = allTrials.filter((t) => t.stimulusType === "nogo");
        const totalCommissions = finalBlocks.reduce(
            (a, b) => a + b.commissionErrors,
            0,
        );
        const totalOmissions = finalBlocks.reduce(
            (a, b) => a + b.omissionErrors,
            0,
        );
        const correctAnswers = allTrials.filter((t) => t.correct).length;

        const allGoRTs = goTrials
            .filter((t) => t.correct && t.responseTimeMs !== null)
            .map((t) => t.responseTimeMs as number);

        const avgRT = allGoRTs.length
            ? allGoRTs.reduce((a, b) => a + b, 0) / allGoRTs.length
            : 0;
        const rtVariabilityGlobal =
            allGoRTs.length >= 2 ? stdDev(allGoRTs) : null;
        const impulsivityIndex = nogoTrials.length
            ? totalCommissions / nogoTrials.length
            : 0;
        const sustainedAttention = goTrials.length
            ? totalOmissions / goTrials.length
            : 0;

        // Fatigue: avg RT last block vs first block
        const avgRTs = finalBlocks.map((b) => b.avgGoRT ?? 0);
        const fatigueIndex =
            avgRTs.length >= 2 ? avgRTs[avgRTs.length - 1] - avgRTs[0] : null;

        const summary = GameSummarySchema.parse({
            gameType: "auditoryGoNoGo",
            sessionId: uuidv4(),
            summary: {
                totalAnswers: allTrials.length,
                correctAnswers,
                accuracy: allTrials.length
                    ? correctAnswers / allTrials.length
                    : 0,
                averageResponseTime: avgRT,
            },
            blocks: finalBlocks,
            totalCommissions,
            totalOmissions,
            impulsivityIndex,
            sustainedAttention,
            rtVariabilityGlobal,
            fatigueIndex,
        });

        onGameComplete(summary);
    };

    // ── Derived ───────────────────────────────────────────────────────────────

    const trialProgress = ((trialIndex + 1) / TRIALS_PER_BLOCK) * 100;
    const blockProgress = (blockIndex / BLOCKS) * 100;
    const isGo = stimState === "go";
    const isNogo = stimState === "nogo";
    const isHit = stimState === "hit";
    const isCommission = stimState === "commission";
    const isOmission = stimState === "omission";

    const circleColor = isHit
        ? "#16a34a"
        : isCommission
          ? "#dc2626"
          : isOmission
            ? "#d97706"
            : IDLE_COLOR;

    const circleLabel =
        isGo || isNogo ? (
            <Volume2 className="w-12 h-12" />
        ) : isHit ? (
            <Check className="w-10 h-10" />
        ) : isCommission ? (
            <div className="flex flex-col items-center gap-1">
                <X className="w-8 h-8" />
                <span className="text-sm font-medium">Impulsivo</span>
            </div>
        ) : isOmission ? (
            <div className="flex flex-col items-center gap-1">
                <AlertTriangle className="w-8 h-8" />
                <span className="text-sm font-medium">Omisión</span>
            </div>
        ) : (
            <MoreHorizontal className="w-8 h-8 opacity-50" />
        );

    const lastBlock = blocks[blocks.length - 1];

    // ─── RENDER: Instructions ─────────────────────────────────────────────────

    if (phase === "instructions") {
        return (
            <div className="flex flex-col items-center justify-center gap-8 min-h-96 p-6">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-bold text-text-main font-sans">
                        Go / No-Go Auditivo
                    </h2>
                    <p className="text-text-body text-sm font-sans max-w-sm">
                        Escucha los sonidos y reacciona o inhibe tu respuesta
                        según la señal que aparezca.
                    </p>
                </div>

                <div className="flex gap-3 flex-wrap justify-center w-full max-w-sm">
                    <Card className="flex-1 items-center text-center min-w-36 gap-3">
                        <div
                            className="w-14 h-14 rounded-full flex items-center justify-center shadow-md bg-brand-primary text-white"
                            style={{ backgroundColor: "#5d44a6" }}
                        >
                            <Volume2 className="w-7 h-7" />
                        </div>
                        <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
                            Señal GO
                        </span>
                        <span
                            className="text-sm font-semibold font-sans text-brand-primary"
                            style={{ color: "#5d44a6" }}
                        >
                            Tono suave → Toca
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            Pulsa Espacio o el botón
                        </span>
                    </Card>

                    <Card className="flex-1 items-center text-center min-w-36 gap-3">
                        <div
                            className="w-14 h-14 rounded-full flex items-center justify-center shadow-md bg-brand-primary text-white"
                            style={{ backgroundColor: "#5d44a6" }}
                        >
                            <VolumeX className="w-7 h-7" />
                        </div>
                        <span className="text-xs text-text-muted uppercase tracking-wide font-medium font-sans">
                            Señal NOGO
                        </span>
                        <span
                            className="text-sm font-semibold font-sans text-brand-primary"
                            style={{ color: "#5d44a6" }}
                        >
                            Timbre grave → No toques
                        </span>
                        <span className="text-xs text-text-muted font-sans">
                            Inhibe la respuesta
                        </span>
                    </Card>
                </div>

                <div className="flex items-start gap-2.5 bg-bg-app border border-border-line rounded-md px-4 py-3 max-w-md text-sm text-text-body font-sans">
                    <ShieldOff className="w-4 h-4 mt-0.5 shrink-0 text-state-warning" />
                    <span>
                        Tienes <strong>{RESPONSE_WINDOW} ms</strong> para
                        reaccionar. El sistema mide si respondes cuando no
                        deberías — eso indica <strong>impulsividad</strong>. Son{" "}
                        <strong>{BLOCKS} bloques</strong> de {TRIALS_PER_BLOCK}{" "}
                        estímulos cada uno.
                    </span>
                </div>

                <Button
                    onClick={() => startBlock(0)}
                    className="px-8 h-11 text-base"
                    icon={<Zap className="w-4 h-4" />}
                >
                    Comenzar
                </Button>
            </div>
        );
    }

    // ─── RENDER: Countdown ────────────────────────────────────────────────────

    if (phase === "countdown") {
        return (
            <div className="flex flex-col items-center justify-center gap-6 min-h-96 p-6">
                <p className="text-text-muted text-sm font-sans uppercase tracking-widest">
                    Bloque {blockIndex + 1} de {BLOCKS} — Prepárate
                </p>
                <div
                    className="w-28 h-28 rounded-full flex items-center justify-center text-5xl font-bold text-white shadow-lg font-sans"
                    style={{ backgroundColor: "#5d44a6" }}
                >
                    {countdown}
                </div>
                <p className="text-text-muted text-xs font-sans">
                    Mantén el dedo listo…
                </p>
            </div>
        );
    }

    // ─── RENDER: Block end ────────────────────────────────────────────────────

    if (phase === "block_end" && lastBlock) {
        return (
            <div className="flex flex-col items-center justify-center gap-6 min-h-96 p-6">
                <h2 className="text-lg font-bold text-text-main font-sans">
                    Bloque {blockIndex + 1} completado
                </h2>

                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                    <Card className="items-center text-center gap-1">
                        <span className="text-xs text-text-muted font-sans">
                            Inhibición correcta
                        </span>
                        <span
                            className="text-2xl font-bold font-sans"
                            style={{ color: GO_COLOR }}
                        >
                            {Math.round(lastBlock.inhibitionRate * 100)}%
                        </span>
                    </Card>
                    <Card className="items-center text-center gap-1">
                        <span className="text-xs text-text-muted font-sans">
                            Errores impulsivos
                        </span>
                        <span
                            className="text-2xl font-bold font-sans"
                            style={{
                                color:
                                    lastBlock.commissionErrors > 2
                                        ? NOGO_COLOR
                                        : GO_COLOR,
                            }}
                        >
                            {lastBlock.commissionErrors}
                        </span>
                    </Card>
                    <Card className="items-center text-center gap-1">
                        <span className="text-xs text-text-muted font-sans">
                            TR medio (GO)
                        </span>
                        <span className="text-2xl font-bold font-sans text-brand-primary">
                            {lastBlock.avgGoRT != null
                                ? Math.round(lastBlock.avgGoRT)
                                : "—"}{" "}
                            ms
                        </span>
                    </Card>
                    <Card className="items-center text-center gap-1">
                        <span className="text-xs text-text-muted font-sans">
                            Variabilidad TR
                        </span>
                        <span className="text-2xl font-bold font-sans text-brand-primary">
                            {lastBlock.rtVariability != null
                                ? Math.round(lastBlock.rtVariability)
                                : "—"}{" "}
                            ms
                        </span>
                    </Card>
                </div>

                {lastBlock.commissionErrors >= 3 && (
                    <div className="flex items-center gap-2 bg-state-error-subtle border border-state-error/30 rounded-md px-4 py-2.5 text-sm text-state-error font-sans">
                        <ShieldOff className="w-4 h-4 shrink-0" />
                        Alta impulsividad detectada en este bloque
                    </div>
                )}

                <Button
                    onClick={() => startBlock(blockIndex + 1)}
                    className="px-8 h-11"
                >
                    Bloque {blockIndex + 2} →
                </Button>
            </div>
        );
    }

    // ─── RENDER: Finished ─────────────────────────────────────────────────────

    if (phase === "finished") {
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
        <div className="flex flex-col gap-4 p-4 select-none">
            {/* Header */}
            <div className="flex justify-between items-center flex-wrap gap-2">
                <Badge
                    label={`🎵 Bloque ${blockIndex + 1} / ${BLOCKS}`}
                    variant="blue"
                    withDot={false}
                    className="h-7 px-3 text-sm font-semibold"
                />
                <div className="flex gap-2">
                    <Badge
                        label={`✅ ${liveCorrect}`}
                        variant="green"
                        withDot={false}
                        className="h-7 px-3 text-sm font-semibold tabular-nums"
                    />
                    <Badge
                        label={`⚡ ${liveCommissions} impulsos`}
                        variant={liveCommissions > 2 ? "red" : "gray"}
                        withDot={false}
                        className="h-7 px-3 text-sm font-semibold tabular-nums"
                    />
                </div>
            </div>

            {/* Trial progress */}
            <div className="w-full h-1.5 bg-border-line rounded-full overflow-hidden">
                <div
                    className="h-full bg-brand-primary rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${trialProgress}%` }}
                />
            </div>

            {/* Main stimulus circle */}
            <div className="flex flex-col items-center justify-center gap-4 py-4">
                <div
                    className="w-40 h-40 rounded-full flex flex-col items-center justify-center shadow-lg transition-all duration-100"
                    style={{
                        backgroundColor: circleColor,
                        transform: isGo || isNogo ? "scale(1.08)" : "scale(1)",
                        boxShadow:
                            isGo || isNogo
                                ? `0 0 0 12px ${IDLE_COLOR}44, 0 4px 24px rgba(0,0,0,0.1)`
                                : "0 2px 8px rgba(0,0,0,0.15)",
                    }}
                >
                    <div
                        className="flex flex-col items-center justify-center font-bold font-sans text-center leading-tight"
                        style={{
                            color:
                                stimState === "idle" || isGo || isNogo
                                    ? "#4b5563"
                                    : "white",
                        }}
                    >
                        {circleLabel}
                    </div>
                </div>

                <p className="text-xs text-text-muted font-sans text-center max-w-48">
                    {isNogo
                        ? "Señal de STOP — no respondas"
                        : isGo
                          ? "¡Responde ahora!"
                          : "Espera el siguiente estímulo…"}
                </p>
            </div>

            {/* Tap button */}
            <button
                onPointerDown={(e) => {
                    e.preventDefault();
                    handleResponse();
                }}
                disabled={
                    stimState === "idle" ||
                    stimState === "hit" ||
                    stimState === "commission" ||
                    stimState === "omission"
                }
                className="w-full rounded-xl py-6 border-2 border-border-line bg-bg-app text-text-body font-semibold font-sans text-base transition-all duration-75 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none cursor-pointer hover:border-brand-primary hover:bg-brand-surface"
                style={
                    isGo
                        ? {
                              borderColor: GO_COLOR,
                              backgroundColor: GO_COLOR + "11",
                              color: GO_COLOR,
                          }
                        : {}
                }
            >
                Tocar &nbsp;
                <span className="text-xs font-normal text-text-muted font-sans">
                    — o Espacio / Enter
                </span>
            </button>

            {/* Legend */}
            <div className="flex gap-2 justify-center text-xs text-text-muted font-sans">
                <span className="flex items-center gap-1">
                    <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: GO_COLOR }}
                    />
                    GO = toca
                </span>
                <span className="text-border-line">|</span>
                <span className="flex items-center gap-1">
                    <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: NOGO_COLOR }}
                    />
                    NO-GO = inhibe
                </span>
            </div>

            {/* Block progress strip */}
            <div className="w-full h-1 bg-border-line rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                        width: `${blockProgress}%`,
                        backgroundColor: "#5d44a6",
                    }}
                />
            </div>
        </div>
    );
};

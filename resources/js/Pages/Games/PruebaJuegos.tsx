import { useState } from "react";
import { AnyGameDetailSchema } from "@/../schemas/gameSchemas";

//========LENGUAJE Y LECTURA========
import { WordsBox } from "@/Components/games/language/WordsBox";
import { KnownWords } from "@/Components/games/language/KnownWords";
import { FonologiaGame } from "@/Components/games/language/Fonologiagame";
import { LexicalDecision } from "@/Components/games/language/LexicalDecision";

//========ATENCIÓN Y CONTROL INHIBITORIO========
import { GoNoGo } from "@/Components/games/attention/Gonogo";
import { StopSignal } from "@/Components/games/attention/StopSignal";
import { SustainedAttention } from "@/Components/games/attention/SustainedAttention";
import { AuditoryAttention } from "@/Components/games/attention/AuditoryAttention";
import { VisualAttention } from "@/Components/games/attention/VisualAttention";

//========FUNCIONES EJECUTIVAS FLEXIBILIDAD Y PLANIFICACIÓN========
import { TowerOfHanoi } from "@/Components/games/planning/TowerOfHanoi";
import { LogicalSequences } from "@/Components/games/planning/LogicalSequences";
import { TrailMaking } from "@/Components/games/planning/TrailMaking";
import { HiddenRule } from "@/Components/games/planning/HiddenRule";

//========MEMORIA Y MEMORIA DE TRABAJO========
import { ReverseSequence } from "@/Components/games/memory/ReverseSequence";
import { VisualMemory } from "@/Components/games/memory/VisualMemory";

//========VISUOESPACIALES Y PERCEPTIVOS========
import { Ubongo } from "@/Components/games/visuospatial/Ubongo";
import { ColorDiscrimination } from "@/Components/games/visuospatial/ColorDiscrimination";
import { EmbeddedFigures } from "@/Components/games/visuospatial/EmbeddedFigures";
import { VisualSearch } from "@/Components/games/visuospatial/VisualSearch";

//========MUSICALES========
import { RhythmMemory } from "@/Components/games/musicals/RhythmMemory";
import { MelodicSequence } from "@/Components/games/musicals/MelodicSequence";
import { BimanualAlterno } from "@/Components/games/musicals/BimanualAlterno";
import { AuditoryGoNoGo } from "@/Components/games/musicals/AuditoryGoNoGo";

//========Reconocimiento de voz y fluidez oral multilingüe========
import { VoiceFlow } from "@/Components/games/VoiceFlow/VoiceFlow";

// ─────────────────────────────────────────────────────────────────────────────

const GAME_CATEGORIES = {
    Lenguaje: { WordsBox, KnownWords, LexicalDecision, FonologiaGame },
    Atención: {
        GoNoGo,
        SustainedAttention,
        StopSignal,
        VisualSearch,
        AuditoryAttention,
        VisualAttention,
    },
    Planificacion: { TowerOfHanoi, LogicalSequences, TrailMaking, HiddenRule },
    Memoria: { ReverseSequence, VisualMemory },
    Visuoespacial: { Ubongo, ColorDiscrimination, EmbeddedFigures },
    Musicales: {
        RhythmMemory,
        MelodicSequence,
        BimanualAlterno,
        AuditoryGoNoGo,
    },
    FluidezOral: {
        VoiceFlow,
    },
} as const;

const ALL_GAMES = Object.values(GAME_CATEGORIES).reduce(
    (acc, cat) => ({ ...acc, ...cat }),
    {} as Record<
        string,
        React.ComponentType<{ onGameComplete: (result: unknown) => void }>
    >,
);

// ─────────────────────────────────────────────────────────────────────────────

export default function DevPlayground() {
    const [active, setActive] = useState<string | null>(null);

    const handleComplete = (raw: unknown) => {
        // raw tiene forma { numErrors, duration, detail: [{ gameType, ... }] }
        const payload = raw as {
            numErrors: number;
            duration: number;
            detail: unknown[];
        };

        // Validamos el objeto de resumen (detail[0]) con el schema discriminado
        const detail = AnyGameDetailSchema.parse(payload.detail[0]);

        console.log("Juego:", detail.gameType);
        console.log("Errores:", payload.numErrors);
        console.log("Duración (ms):", payload.duration);
        console.log("Aciertos:", detail.correctAnswers);
        console.log("Total:", detail.totalAnswers);
        console.log(
            "Precisión:",
            detail.accuracy,
            detail.gameType === "colorDiscrimination" ||
                detail.gameType === "embeddedFigures" ||
                detail.gameType === "visualsearch"
                ? "(0–1)"
                : "%",
        );

        // Campos específicos por juego (TypeScript los infiere correctamente gracias al discriminatedUnion)
        if (detail.gameType === "gonogo") {
            console.log("Errores de comisión:", detail.commissionErrors);
            console.log("Índice de impulsividad:", detail.impulsivityIndex);
        }

        if (detail.gameType === "tower-of-hanoi") {
            console.log("Eficiencia:", detail.efficiency, "%");
            console.log("Completado:", detail.completed);
            console.log("Movimientos extra:", detail.extraMoves);
        }

        if (detail.gameType === "trailmaking") {
            console.log("Cambio cognitivo:", detail.cognitiveSwitch);
        }

        if (detail.gameType === "stopsignal") {
            console.log("SSRT:", detail.ssrt, "ms");
            console.log("Tasa de inhibición:", detail.inhibitionRate, "%");
        }

        if (detail.gameType === "hiddenrule") {
            console.log("Errores perseverativos:", detail.perseverativeErrors);
            console.log("Cambios de regla:", detail.ruleChanges);
        }

        if (detail.gameType === "visualsearch") {
            console.log("Índice de fatiga:", detail.fatigueIndex);
        }

        // Aquí enviarías el resultado a Laravel vía Inertia o fetch:
        // router.post('/resultados', { resultado: payload });

        alert(
            `Juego completado ✓\n` +
                `Aciertos: ${detail.correctAnswers} / ${detail.totalAnswers}\n` +
                `Precisión: ${detail.accuracy}${detail.gameType === "colorDiscrimination" || detail.gameType === "embeddedFigures" || detail.gameType === "visualsearch" ? "" : "%"}\n` +
                `Duración: ${(payload.duration / 1000).toFixed(1)}s`,
        );

        setActive(null);
    };

    const ActiveGame = active ? ALL_GAMES[active] : null;

    return (
        <div className="min-h-screen bg-bg-app p-8">
            <div className="max-w-2xl mx-auto space-y-6">
                <h1 className="text-2xl font-bold text-text-main">
                    Prueba de los Juegos
                </h1>

                <div className="space-y-4">
                    {Object.entries(GAME_CATEGORIES).map(
                        ([category, games]) => (
                            <div key={category}>
                                <h2 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-2">
                                    {category}
                                </h2>
                                <div className="flex gap-2 flex-wrap">
                                    {Object.keys(games).map((key) => (
                                        <button
                                            key={key}
                                            onClick={() => setActive(key)}
                                            className={`px-4 py-2 rounded-md text-sm font-medium transition-opacity ${
                                                active === key
                                                    ? "bg-brand-primary text-white opacity-100 ring-2 ring-brand-primary ring-offset-2"
                                                    : "bg-brand-primary text-white hover:opacity-90"
                                            }`}
                                        >
                                            {key}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ),
                    )}
                </div>

                {ActiveGame && (
                    <div className="bg-bg-card rounded-lg shadow p-4">
                        <ActiveGame onGameComplete={handleComplete} />
                    </div>
                )}
            </div>
        </div>
    );
}

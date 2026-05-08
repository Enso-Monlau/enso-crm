import { useState } from "react";
import { WordsBox } from "@/Components/games/language/WordsBox";
import { KnownWords } from "@/Components/games/language/KnownWords";
import { FonologiaGame } from "@/Components/games/language/Fonologiagame";
import { LexicalDecision } from "@/Components/games/language/LexicalDecision";
import { RANGame } from "@/Components/games/language/RAN";
import { GoNoGo } from "@/Components/games/attention/Gonogo";
import { StopSignal } from "@/Components/games/attention/StopSignal";
import { SustainedAttention } from "@/Components/games/attention/SustainedAttention";
import { TowerOfHanoi } from "@/Components/games/planning/TowerOfHanoi";
import { LogicalSequences } from "@/Components/games/planning/LogicalSequences";
import { TrailMaking } from "@/Components/games/planning/TrailMaking";
import { HiddenRule } from "@/Components/games/planning/HiddenRule";
import { ReverseSequence } from "@/Components/games/memory/ReverseSequence";
import { VisualMemory } from "@/Components/games/memory/VisualMemory";
import { Ubongo } from "@/Components/games/visuospatial/Ubongo";
import { Cube3D } from "@/Components/games/visuospatial/Cube3d";
import { ColorDiscrimination } from "@/Components/games/visuospatial/ColorDiscrimination";
import { EmbeddedFigures } from "@/Components/games/visuospatial/EmbeddedFigures";
import { VisualAttentionThree } from "@/Components/games/visuospatial/VisualAttention";
import {
    AnyGameResult,
    validateGameResult,
} from "@/../../resources/schemas/gameSchemas";
import { RhythmMemory } from "@/Components/games/musicales/RhythmMemory";

const GAME_CATEGORIES = {
    Lenguaje: { WordsBox, KnownWords, LexicalDecision, FonologiaGame, RANGame },
    Atención: { GoNoGo, SustainedAttention, StopSignal },
    Planificacion: { TowerOfHanoi, LogicalSequences, TrailMaking, HiddenRule },
    Memoria: {
        ReverseSequence,
        VisualMemory,
        //NBack
    },
    Visuoespacial: {
        Ubongo,
        ColorDiscrimination,
        Cube3D,
        EmbeddedFigures,
        VisualAttentionThree,
    },
    Musicales: { RhythmMemory },
} as const;

const ALL_GAMES = Object.values(GAME_CATEGORIES).reduce(
    (acc, cat) => ({ ...acc, ...cat }),
    {} as Record<
        string,
        React.ComponentType<{ onGameComplete: (result: unknown) => void }>
    >,
);

export default function DevPlayground() {
    const [active, setActive] = useState<string | null>(null);

    const handleComplete = (raw: unknown) => {
        const result: AnyGameResult = validateGameResult(raw);

        console.log("Juego:", result.gameType);
        console.log("Aciertos:", result.summary.correctAnswers);
        console.log("Total:", result.summary.totalAnswers);
        console.log("Precisión:", result.summary.accuracy, "%");

        if (result.gameType === "gonogo") {
            console.log(
                "Errores de comisión:",
                result.summary.commissionErrors,
            );
            console.log(
                "Índice de impulsividad:",
                result.summary.impulsivityIndex,
            );
        }

        if (result.gameType === "tower-of-hanoi") {
            console.log("Eficiencia:", result.summary.efficiency, "%");
            console.log("Completado:", result.summary.completed);
        }

        if (result.gameType === "trailmaking") {
            console.log("Cambio cognitivo:", result.cognitiveSwitch);
        }

        // 4. Aquí enviarías el resultado a Laravel vía Inertia o fetch
        // router.post('/resultados', { resultado: result });

        alert(
            `Juego completado ✓\n` +
                `Aciertos: ${result.summary.correctAnswers}/${result.summary.totalAnswers}\n` +
                `Precisión: ${result.summary.accuracy}%`,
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

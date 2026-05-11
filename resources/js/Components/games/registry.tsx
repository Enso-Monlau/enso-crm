import React from 'react';
import { KnownWords } from './language/KnownWords';
import { LexicalDecision } from './language/LexicalDecision';
import { WordsBox } from './language/WordsBox';
import { SustainedAttention } from './attention/SustainedAttention';
import { GoNoGo } from './attention/Gonogo';
import { ReverseSequence } from './memory/ReverseSequence';
import { LogicalSequences } from './planning/LogicalSequences';
import { TrailMaking } from './planning/TrailMaking';
import { TowerOfHanoi } from './planning/TowerOfHanoi';

// ─── Umbrales de riesgo por juego ────────────────────────────────────────────
//
// El SOP define reglas que clasifican el resultado de una sesión (tiempo +
// errores) en un nivel de riesgo. Estas reglas NO configuran el juego en sí;
// el SOP las consulta al revisar los resultados del alumno.
//
// Una regla aplica si el resultado encaja en todos los rangos definidos.
// Los límites null significan "sin cota" (0 o infinito según el lado).
// Las reglas se evalúan en orden; gana la primera que encaja.

export type RiskLevel = 'alto' | 'medio' | 'bajo';

export interface RiskRule {
    level: RiskLevel;
    minTime: number | null;    // segundos — null = sin cota inferior
    maxTime: number | null;    // segundos — null = sin cota superior
    minErrors: number | null;  // null = sin cota inferior
    maxErrors: number | null;  // null = sin cota superior
}

export interface GameParams {
    riskRules: RiskRule[];
    xp: number | null;
}

// ─── Resultado que devuelve el juego al terminar ──────────────────────────────

export interface StandardGameResult {
    /** Número de errores cometidos durante la partida */
    numErrors: number;
    /** Duración total de la partida en milisegundos */
    duration: number;
    /** Datos detallados específicos del juego (ensayos, respuestas, etc.) */
    detail?: Record<string, unknown>[];
}

// ─── Props que recibe cada componente de juego ────────────────────────────────

export interface GameComponentProps {
    /** Parámetros de configuración definidos por el SOP para esta colección */
    params: GameParams;
    /** Callback que el juego DEBE llamar al terminar con su resultado */
    onGameComplete: (result: StandardGameResult) => void;
}

// ─── Registro slug → componente React ────────────────────────────────────────
//
// INSTRUCCIONES PARA BACK-END (compañera):
//
// 1. Cada juego en enso_games debe tener un valor único en la columna `slug`
//    (ej. 'gonogo', 'known-words', 'tower-of-hanoi').
//
// 2. El componente React del juego debe aceptar la prop `onGameComplete`
//    (ver GameComponentProps arriba) y llamarla al terminar con:
//      { numErrors: number, duration: number, detail?: [...] }
//
// 3. Importa el componente aquí y añádelo al mapa con su slug exacto.
//
// Ejemplo:
//   import { Gonogo }       from './attention/Gonogo';
//   import { KnownWords }   from './language/KnownWords';
//
//   const GAME_REGISTRY: Record<string, React.FC<GameComponentProps>> = {
//     'gonogo':       Gonogo,
//     'known-words':  KnownWords,
//   };
//
// ─────────────────────────────────────────────────────────────────────────────

const GAME_REGISTRY: Record<string, React.FC<GameComponentProps>> = {
    'known-words': KnownWords as unknown as React.FC<GameComponentProps>,
    'lexical-decision': LexicalDecision as unknown as React.FC<GameComponentProps>,
    // 'ran': Ran,
    // 'phonological-awareness': tbd,
    'words-box': WordsBox as unknown as React.FC<GameComponentProps>,
    // 'selective-visual-attention': tbd,
    // 'selective-auditory-attention': tbd,
    'sustained-attention': SustainedAttention as unknown as React.FC<GameComponentProps>,
    'go-no-go': GoNoGo as unknown as React.FC<GameComponentProps>,
    //stop-sginal
    // visual memory
    'reverse-sequence': ReverseSequence as unknown as React.FC<GameComponentProps>,
    // n-back
    // corsi-visuospatial
    // hidden rule classification
    'logical-sequences': LogicalSequences as unknown as React.FC<GameComponentProps>,
    'trail-making': TrailMaking as unknown as React.FC<GameComponentProps>,
    'tower-of-hanoi': TowerOfHanoi as unknown as React.FC<GameComponentProps>,
    // resto de juegos aun no implementados...
};

/**
 * Devuelve el componente React para un slug dado, o null si no está registrado.
 * Play.tsx usa esta función para decidir si renderizar el componente o el iframe.
 */
export function resolveGame(slug: string): React.FC<GameComponentProps> | null {
    return GAME_REGISTRY[slug] ?? null;
}

export default GAME_REGISTRY;

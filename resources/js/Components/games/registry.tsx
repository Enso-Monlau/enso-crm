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
import { PhonologicAwerness } from './language/PhonologicAwerness';
import { VisualAttention } from './attention/VisualAttention';
import { AuditoryAttention } from './attention/AuditoryAttention';
import { StopSignal } from './attention/StopSignal';
import { VisualMemory } from './memory/VisualMemory';
import { HiddenRule } from './planning/HiddenRule';
import { Ubongo } from './visuospatial/Ubongo';
import { OverlappedFigures } from './visuospatial/OverlappedFigures';
import { VisualSearch } from './visuospatial/VisualSearch';
import { ColorDiscrimination } from './visuospatial/ColorDiscrimination';
import { MelodicSequence } from './musicals/MelodicSequence';
import { RhythmMemory } from './musicals/RhythmMemory';

// ─── Tipos de nivel de riesgo ────────────────────────────────────────────────

export type RiskLevel = 'alto' | 'medio' | 'bajo';

export interface RiskRule {
    level: RiskLevel;
    minTime: number | null;
    maxTime: number | null;
    minErrors: number | null;
    maxErrors: number | null;
}

// ─── Parámetros de configuración del juego ───────────────────────────────────
//
// El SOP define estos valores al añadir un juego a una colección.
// El componente del juego los usa para configurar su dificultad y duración.
// Si un parámetro es null, el juego usa su valor por defecto interno.

export interface GameParams {
    /** Número mínimo de errores esperados */
    minErrors?: number | null;
    /** Número máximo de errores permitidos */
    maxErrors?: number | null;
    /** Duración mínima de la sesión en segundos */
    minTime?: number | null;
    /** Duración máxima de la sesión en segundos */
    maxTime?: number | null;
    /** XP que gana el alumno al completar el juego */
    xp: number | null;
    /** Reglas de riesgo definidas en el formulario de colección */
    riskRules?: RiskRule[];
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
    'words-box': WordsBox as unknown as React.FC<GameComponentProps>,
    'known-words': KnownWords as unknown as React.FC<GameComponentProps>,
    'lexical-decision': LexicalDecision as unknown as React.FC<GameComponentProps>,
    'phonological-awareness': PhonologicAwerness as unknown as React.FC<GameComponentProps>,
    'visual-attention': VisualAttention as unknown as React.FC<GameComponentProps>,
    'auditory-attention': AuditoryAttention as unknown as React.FC<GameComponentProps>,
    'sustained-attention': SustainedAttention as unknown as React.FC<GameComponentProps>,
    'go-no-go': GoNoGo as unknown as React.FC<GameComponentProps>,
    'stop-signal': StopSignal as unknown as React.FC<GameComponentProps>,
    'visual-memory': VisualMemory as unknown as React.FC<GameComponentProps>,
    'reverse-sequence': ReverseSequence as unknown as React.FC<GameComponentProps>,
    'hidden-rule': HiddenRule as unknown as React.FC<GameComponentProps>,
    'logical-sequences': LogicalSequences as unknown as React.FC<GameComponentProps>,
    'trail-making': TrailMaking as unknown as React.FC<GameComponentProps>,
    'tower-of-hanoi': TowerOfHanoi as unknown as React.FC<GameComponentProps>,
    'ubongo': Ubongo as unknown as React.FC<GameComponentProps>,
    'overlapped-figures': OverlappedFigures as unknown as React.FC<GameComponentProps>,
    'visual-search': VisualSearch as unknown as React.FC<GameComponentProps>,
    'color-discrimination': ColorDiscrimination as unknown as React.FC<GameComponentProps>,
    'melodic-sequence': MelodicSequence as unknown as React.FC<GameComponentProps>,
    'rhythm-memory': RhythmMemory as unknown as React.FC<GameComponentProps>,
};

/**
 * Devuelve el componente React para un slug dado, o null si no está registrado.
 * Play.tsx usa esta función para decidir si renderizar el componente o el iframe.
 */
export function resolveGame(slug: string): React.FC<GameComponentProps> | null {
    return GAME_REGISTRY[slug] ?? null;
}

export default GAME_REGISTRY;

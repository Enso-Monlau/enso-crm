import React from 'react';

// ─── Parámetros de configuración del juego ───────────────────────────────────
//
// El SOP define estos valores al añadir un juego a una colección.
// El componente del juego los usa para configurar su dificultad y duración.
// Si un parámetro es null, el juego usa su valor por defecto interno.

export interface GameParams {
    /** Número mínimo de errores esperados — el juego usa esto para calibrar dificultad */
    minErrors: number | null;
    /** Número máximo de errores permitidos — el juego usa esto como umbral de dificultad */
    maxErrors: number | null;
    /** Duración mínima de la sesión en segundos */
    minTime: number | null;
    /** Duración máxima de la sesión en segundos */
    maxTime: number | null;
    /** XP que gana el alumno al completar el juego */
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
    // ← compañera: añadir aquí los juegos con su slug
};

/**
 * Devuelve el componente React para un slug dado, o null si no está registrado.
 * Play.tsx usa esta función para decidir si renderizar el componente o el iframe.
 */
export function resolveGame(slug: string): React.FC<GameComponentProps> | null {
    return GAME_REGISTRY[slug] ?? null;
}

export default GAME_REGISTRY;

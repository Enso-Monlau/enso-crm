import React, { useCallback, useEffect } from 'react';
import { X } from 'lucide-react';
import { resolveGame, StandardGameResult, GameParams } from '@/Components/games/registry';

// ─── Tipos públicos ───────────────────────────────────────────────────────────

export interface PlayableGame {
    /** collection_game_id — usado en el endpoint de resultado */
    id: string;
    /**
     * Slug del juego (enso_games.slug).
     * Si existe en el registry → se renderiza el componente React.
     * Si no existe o es undefined → se carga el iframe con gamePath.
     */
    slug?: string;
    name: string;
    subtitle?: string;
    /** URL de fallback para el iframe cuando el slug no está en el registry */
    gamePath: string;
    /**
     * Parámetros de configuración del juego definidos por el SOP en la colección.
     * Se pasan directamente al componente React para que configure su dificultad/duración.
     */
    params?: GameParams;
    color?: string;
    icon?: string;
}

export interface GameResult {
    numErrors: number;
    duration: number;
    detail?: Record<string, unknown>[];
}

interface PlayProps {
    game: PlayableGame;
    onClose: () => void;
    /**
     * Callback cuando el juego termina.
     * El primer argumento es game.id (= collection_game_id).
     * El padre es responsable de guardar el resultado via POST.
     */
    onResult?: (collectionGameId: string, result: GameResult) => void;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const Play: React.FC<PlayProps> = ({ game, onClose, onResult }) => {

    // ── Modo componente: el juego tiene slug registrado ───────────────────────
    const GameComponent = game.slug ? resolveGame(game.slug) : null;

    const handleComponentComplete = useCallback((result: StandardGameResult) => {
        onResult?.(game.id, {
            numErrors: result.numErrors,
            duration:  result.duration,
            detail:    result.detail ?? [],
        });
    }, [game.id, onResult]);

    // ── Modo iframe: escucha postMessage del juego externo ────────────────────
    const handleMessage = useCallback((event: MessageEvent) => {
        if (event.data?.type !== 'enso:game:result') return;
        onResult?.(game.id, {
            numErrors: event.data.numErrors ?? 0,
            duration:  event.data.duration  ?? 0,
        });
    }, [game.id, onResult]);

    useEffect(() => {
        if (GameComponent) return; // componente nativo, no necesita postMessage
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [GameComponent, handleMessage]);

    // ─────────────────────────────────────────────────────────────────────────

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">

            {/* Barra superior */}
            <div className="flex items-center justify-between px-4 py-3 bg-black/80 backdrop-blur shrink-0">
                <div className="flex flex-col">
                    <span className="text-white text-sm font-semibold font-sans">{game.name}</span>
                    {game.subtitle && (
                        <span className="text-white/50 text-xs font-sans">{game.subtitle}</span>
                    )}
                </div>
                <button
                    onClick={onClose}
                    className="text-white/70 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
                    aria-label="Cerrar juego"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Contenido: componente React o iframe */}
            <div className="flex-1 w-full overflow-y-auto bg-bg-card">
                {GameComponent ? (
                    <GameComponent
                        params={game.params ?? { riskRules: [], xp: null }}
                        onGameComplete={handleComponentComplete}
                    />
                ) : (
                    <iframe
                        src={game.gamePath}
                        className="w-full h-full border-none"
                        title={game.name}
                        allow="microphone; autoplay"
                    />
                )}
            </div>

        </div>
    );
};

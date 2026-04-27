import React, { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';

export interface PlayableGame {
    id: string;
    name: string;
    subtitle?: string;
    gamePath: string;
}

export interface GameResult {
    numErrors: number;
    duration: number;
}

interface PlayProps {
    game: PlayableGame;
    onClose: () => void;
    onResult?: (gameId: string, result: GameResult) => void;
}

export const Play: React.FC<PlayProps> = ({ game, onClose, onResult }) => {
    const handleMessage = useCallback((event: MessageEvent) => {
        if (event.data?.type === 'enso:game:result' && onResult) {
            onResult(game.id, {
                numErrors: event.data.numErrors ?? 0,
                duration:  event.data.duration  ?? 0,
            });
        }
    }, [game.id, onResult]);

    useEffect(() => {
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [handleMessage]);

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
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

            <iframe
                src={game.gamePath}
                className="flex-1 w-full border-none"
                title={game.name}
                allow="microphone; autoplay"
            />
        </div>
    );
};

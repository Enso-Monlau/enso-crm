import React from 'react';
import { GameListItem } from '../shared/GameListItem';
import { SearchBar } from '../shared/SearchBar';
import { Card } from '../ui/Card';
import { Package } from 'lucide-react';
import { getGameIcon } from '@/Components/shared/gameIconMap';

export interface GameOption {
  id: string | number;
  name: string;
  icon?: string | null;
  color?: string | null;
}

interface GameSelectorPanelProps {
  availableGames: GameOption[];
  onAddGame?: (gameId: string | number) => void;
  onOpenSearch?: () => void;
  className?: string;
}

export const GameSelectorPanel: React.FC<GameSelectorPanelProps> = ({
  availableGames,
  onAddGame,
  onOpenSearch,
  className = ''
}) => {

  return (
    <Card noPadding className={`w-full max-w-lg p-4 gap-4 h-fit ${className}`}>

      <SearchBar
        variant="default"
        onClick={onOpenSearch}
      />

      <div className="flex flex-col gap-2.5 max-h-100 overflow-y-auto pr-1 w-full">

        {availableGames.length > 0 ? (
          availableGames.map((game) => (
            <div key={game.id} className="shrink-0">
              <GameListItem
                variant="reduced"
                title={game.name}
                icon={getGameIcon(game.icon, 24)}
                onAdd={() => onAddGame?.(game.id)}
                color={game.color ? game.color : '00519f'}
              />
            </div>
          ))
        ) : (
          <div className="w-full py-12 flex flex-col items-center justify-center text-center gap-2">
            <Package size={32} className="text-text-muted/50" />
            <span className="text-sm font-medium font-sans text-text-muted">
              No games available.
            </span>
          </div>
        )}

      </div>
    </Card>
  );
};

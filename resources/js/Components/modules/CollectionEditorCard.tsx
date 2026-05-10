import React, { useState, useRef } from 'react';
import { Pencil, Save, X, Search, Package, Brain, Plus, CalendarClock } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TextInput } from '../ui/TextInput';
import { TextArea } from '../ui/TextArea';
import { SearchBar } from '../shared/SearchBar';
import { GameListItem, GameParams } from '../shared/GameListItem';

export interface CollectionMeta {
  name: string;
  description: string;
  dueDate?: string;
  tags: string[];
  groups: string[];
}

export interface CollectionGame {
  id: string;
  name: string;
  iconType?: 'box' | 'brain' | 'puzzle';
  // Parámetros de configuración del juego en esta colección
  minErrors?: number | null;
  maxErrors?: number | null;
  minTime?:   number | null;  // segundos
  maxTime?:   number | null;  // segundos
  xp?:        number | null;
}

interface CollectionEditorCardProps {
  data: CollectionMeta;
  games: CollectionGame[];
  onChange: (data: CollectionMeta) => void;
  onDeleteGame?: (gameId: string) => void;
  onUpdateGame?: (gameId: string, params: GameParams) => void;
  readOnly?: boolean;
  initialEditing?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  className?: string;
}

export const CollectionEditorCard: React.FC<CollectionEditorCardProps> = ({
  data,
  games,
  onUpdateGame,
  onChange,
  onDeleteGame,
  readOnly = false,
  initialEditing = false,
  onConfirm,
  onCancel,
  className = ''
}) => {
  const [isEditing, setIsEditing] = useState(initialEditing);
  const [localData, setLocalData] = useState<CollectionMeta>(data);
  const beforeEditRef = useRef<CollectionMeta>(data);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredGames = games.filter(game =>
    game.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const update = (next: CollectionMeta) => {
    setLocalData(next);
    onChange(next);
  };

  const handleEdit = () => {
    beforeEditRef.current = localData;
    setIsEditing(true);
  };

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      const prev = beforeEditRef.current;
      setLocalData(prev);
      onChange(prev);
      setIsEditing(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    update({ ...localData, tags: localData.tags.filter(t => t !== tagToRemove) });
  };

  const removeGroup = (groupToRemove: string) => {
    update({ ...localData, groups: localData.groups.filter(g => g !== groupToRemove) });
  };

  return (
    <Card className={`w-full flex flex-col gap-8 ${className}`}>

      <div className="w-full flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <Badge label="Colección" withDot={false} />

          {!readOnly && !initialEditing && (
            !isEditing ? (
              <Button variant="ghost" icon={<Pencil size={16} />} onClick={handleEdit}>
                Editar Info
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="ghost" icon={<X size={16} />} onClick={handleCancel}>Cancelar</Button>
                <Button variant="primary" icon={<Save size={16} />} onClick={handleConfirm}>Confirmar</Button>
              </div>
            )
          )}
        </div>

        {isEditing ? (
          <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2">
            <TextInput
              label="Título de la Colección"
              value={localData.name}
              onChange={(e) => update({ ...localData, name: e.target.value })}
            />
            <TextArea
              label="Descripción"
              value={localData.description}
              rows={4}
              onChange={(e) => update({ ...localData, description: e.target.value })}
            />
            <TextInput
              label="Fecha límite"
              type="date"
              value={localData.dueDate ?? ''}
              onChange={(e) => update({ ...localData, dueDate: e.target.value || undefined })}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold font-sans text-text-main tracking-tight">
              {localData.name}
            </h2>
            <p className="text-sm font-sans text-text-body leading-relaxed">
              {localData.description}
            </p>
            {localData.dueDate && (
              <div className="flex items-center gap-1.5 text-sm text-text-muted font-sans mt-1">
                <CalendarClock size={14} className="shrink-0" />
                <span>
                  Fecha límite:{' '}
                  <span className="font-medium text-text-main">
                    {new Date(localData.dueDate + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="w-full h-px bg-border-line" />

      <div className="w-full bg-bg-app rounded-lg p-5 flex flex-col sm:flex-row gap-6">

        <div className="flex-1 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-medium font-sans text-text-main">{readOnly ? 'Clases asignadas' : 'Asignar a Clases'}</h3>
            {isEditing && <Button variant="ghost" icon={<Plus size={14} />} className="h-6 px-2 text-xs">Añadir</Button>}
          </div>
          <div className="flex flex-wrap gap-2 bg-bg-card p-3 rounded-lg border border-border-line min-h-15">
            {localData.groups.map(group => (
              <Badge
                key={group}
                variant="green"
                label={group}
                className={isEditing ? "cursor-pointer hover:bg-state-error-subtle hover:text-state-error" : ""}
                onClick={() => isEditing && removeGroup(group)}
                title={isEditing ? "Clic para eliminar" : ""}
              />
            ))}
            {localData.groups.length === 0 && <span className="text-xs text-text-muted m-auto">No hay clases asignadas</span>}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-medium font-sans text-text-main">Etiquetas (Tags)</h3>
            {isEditing && <Button variant="ghost" icon={<Plus size={14} />} className="h-6 px-2 text-xs">Nuevo Tag</Button>}
          </div>
          <div className="flex flex-wrap gap-2 bg-bg-card p-3 rounded-lg border border-border-line min-h-15">
            {localData.tags.map(tag => (
              <Badge
                key={tag}
                label={`#${tag}`}
                className={isEditing ? "cursor-pointer hover:bg-state-error-subtle hover:text-state-error" : ""}
                onClick={() => isEditing && removeTag(tag)}
                title={isEditing ? "Clic para eliminar" : ""}
              />
            ))}
            {localData.tags.length === 0 && <span className="text-xs text-text-muted m-auto">Sin etiquetas</span>}
          </div>
        </div>

      </div>

      <div className="w-full flex flex-col gap-4">

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-lg font-medium font-sans text-text-main">
            Juegos en esta colección ({games.length})
          </h3>
          <div className="w-full sm:w-64">
            <SearchBar
              variant="compact"
              placeholder="Buscar juego..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 max-h-125 overflow-y-auto pr-2">
          {filteredGames.length > 0 ? (
            filteredGames.map((game) => (
              <div className='shrink-0'>
              <GameListItem
                key={game.id}
                variant="normal"
                title={game.name}
                icon={game.iconType === 'brain' ? <Brain size={32} /> : <Package size={32} />}
                params={{
                  minErrors: game.minErrors ?? null,
                  maxErrors: game.maxErrors ?? null,
                  minTime:   game.minTime   ?? null,
                  maxTime:   game.maxTime   ?? null,
                  xp:        game.xp        ?? null,
                }}
                readOnly={readOnly}
                onDelete={readOnly ? undefined : () => onDeleteGame?.(game.id)}
                onSave={readOnly ? undefined : (params) => onUpdateGame?.(game.id, params)}
              /></div>
            ))
          ) : (
            <div className="w-full py-10 flex flex-col items-center justify-center text-text-muted bg-bg-app rounded-xl border border-dashed border-border-line">
              <Search size={24} className="mb-2 opacity-50" />
              <p className="text-sm">No se encontraron juegos.</p>
            </div>
          )}
        </div>

      </div>

    </Card>
  );
};

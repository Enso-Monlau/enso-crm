import React, { useState, useRef, useEffect } from 'react';
import { Pencil, Save, X, Search, Plus, CalendarClock, Users, Loader2, Tag, Trash2 } from 'lucide-react';
import { getGameIcon } from '@/Components/shared/gameIconMap';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TextInput } from '../ui/TextInput';
import { TextArea } from '../ui/TextArea';
import { SearchBar } from '../shared/SearchBar';
import { GameListItem } from '../shared/GameListItem';
import type { GameParams, RiskRule } from '@/Components/games/registry';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface CollectionGroup {
  id: string;
  name: string;
  studentsCount?: number;
}

export interface CollectionMeta {
  name: string;
  description: string;
  dueDate?: string;    // formato 'YYYY-MM-DDTHH:mm' (datetime-local)
  tags: string[];
  groups: CollectionGroup[];
}

export interface CollectionGame {
  id: string;
  name: string;
  icon?: string | null;
  color?: string | null;
  riskRules?: RiskRule[];
  xp?: number | null;
}

interface CollectionEditorCardProps {
  data: CollectionMeta;
  games: CollectionGame[];
  onChange: (data: CollectionMeta) => void;
  onDeleteCollection?: () => void;
  onDeleteGame?: (gameId: string) => void;
  onUpdateGame?: (gameId: string, params: GameParams) => void;
  readOnly?: boolean;
  initialEditing?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  className?: string;
}

// ─── Buscador de grupos (inline) ──────────────────────────────────────────────

interface GroupSearchResult { id: string; name: string; studentsCount?: number; }

function GroupSearch({ selected, onAdd }: {
  selected: CollectionGroup[];
  onAdd: (g: CollectionGroup) => void;
}) {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<GroupSearchResult[]>([]);
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const hasTyped              = useRef(false);
  const timeout               = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wrapRef               = useRef<HTMLDivElement>(null);

  const fetchGroups = async (q: string) => {
    setLoading(true);
    try {
      const res  = await fetch(`/api/groups/search?role=student&q=${encodeURIComponent(q)}`);
      const data: { value: string; label: string; meta?: { studentsCount?: number } }[] = await res.json();
      setResults(data.map(d => ({ id: d.value, name: d.label, studentsCount: d.meta?.studentsCount })));
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasTyped.current) return;
    clearTimeout(timeout.current);
    if (!query.trim()) { setResults([]); setOpen(false); return; }
    timeout.current = setTimeout(() => fetchGroups(query), 300);
    return () => clearTimeout(timeout.current);
  }, [query]);

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const pick = (g: GroupSearchResult) => {
    onAdd(g);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const available = results.filter(r => !selected.some(s => s.id === r.id));

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center gap-2 bg-bg-card border border-border-line rounded-lg px-3 h-9 focus-within:ring-2 focus-within:ring-brand-primary/30">
        {loading
          ? <Loader2 size={13} className="text-brand-primary animate-spin shrink-0" />
          : <Search size={13} className="text-text-muted shrink-0" />
        }
        <input
          type="text"
          value={query}
          onChange={e => { hasTyped.current = true; setQuery(e.target.value); }}
          onFocus={() => {
            if (results.length > 0) { setOpen(true); return; }
            fetchGroups('');
          }}
          placeholder="Buscar clase de alumnos..."
          className="flex-1 text-sm outline-none bg-transparent text-text-main placeholder:text-text-muted"
        />
      </div>
      {open && available.length > 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-bg-card border border-border-line rounded-lg shadow-lg overflow-hidden">
          {available.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => pick(g)}
              className="w-full text-left px-3 py-2 text-sm text-text-main hover:bg-bg-app flex items-center gap-2 transition-colors"
            >
              <Users size={13} className="text-text-muted shrink-0" />
              {g.name}
            </button>
          ))}
        </div>
      )}
      {open && query.trim() && available.length === 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-bg-card border border-border-line rounded-lg shadow-sm px-3 py-2 text-xs text-text-muted">
          Sin resultados
        </div>
      )}
    </div>
  );
}

// ─── Helpers de fecha ─────────────────────────────────────────────────────────

function formatDueDate(value: string): string {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString('es-ES', {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// ─── Componente principal ─────────────────────────────────────────────────────

export const CollectionEditorCard: React.FC<CollectionEditorCardProps> = ({
  data,
  games,
  onUpdateGame,
  onChange,
  onDeleteGame,
  onDeleteCollection,
  readOnly = false,
  initialEditing = false,
  onConfirm,
  onCancel,
  className = ''
}) => {
  const [isEditing, setIsEditing]   = useState(initialEditing);
  const [localData, setLocalData]   = useState<CollectionMeta>(data);
  const beforeEditRef               = useRef<CollectionMeta>(data);
  const [searchTerm, setSearchTerm] = useState('');
  const [tagInput, setTagInput]     = useState('');
  const [tagOpen, setTagOpen]       = useState(false);
  const tagInputRef                 = useRef<HTMLInputElement>(null);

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
    if (onConfirm) { onConfirm(); } else { setIsEditing(false); }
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

  const removeGroup = (groupId: string) =>
    update({ ...localData, groups: localData.groups.filter(g => g.id !== groupId) });

  const addGroup = (group: CollectionGroup) => {
    if (localData.groups.some(g => g.id === group.id)) return;
    update({ ...localData, groups: [...localData.groups, group] });
  };

  const removeTag = (tagToRemove: string) =>
    update({ ...localData, tags: localData.tags.filter(t => t !== tagToRemove) });

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (!trimmed || localData.tags.includes(trimmed)) { setTagInput(''); setTagOpen(false); return; }
    update({ ...localData, tags: [...localData.tags, trimmed] });
    setTagInput('');
    setTagOpen(false);
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); addTag(); }
    if (e.key === 'Escape') { setTagOpen(false); setTagInput(''); }
  };

  return (
    <Card className={`w-full flex flex-col gap-8 ${className} justify-center `}>

      {/* ── Metadatos ──────────────────────────────────────────────────────── */}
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
            {!readOnly && (
              <TextInput
                label="Fecha límite"
                type="datetime-local"
                value={localData.dueDate ?? ''}
                onChange={(e) => update({ ...localData, dueDate: e.target.value || undefined })}
              />
            )}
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
                    {formatDueDate(localData.dueDate)}
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="w-full h-px bg-border-line" />

      {/* ── Grupos y tags ──────────────────────────────────────────────────── */}
      <div className="w-full bg-bg-app rounded-lg p-5 flex flex-col sm:flex-row gap-6">

        {/* Grupos */}
        <div className="flex-1 flex flex-col gap-3">
          <h3 className="text-sm font-medium font-sans text-text-main">
            {readOnly ? 'Clases asignadas' : 'Asignar a Clases'}
          </h3>

          {/* Buscador — solo editable (no readOnly) */}
          {!readOnly && isEditing && (
            <GroupSearch selected={localData.groups} onAdd={addGroup} />
          )}

          <div className="flex flex-wrap gap-2 bg-bg-card p-3 rounded-lg border border-border-line min-h-12">
            {localData.groups.map(group => (
              <div
                key={group.id}
                className={`flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-md border text-xs font-medium font-sans bg-brand-surface border-brand-primary/20 text-brand-primary ${!readOnly && isEditing ? 'cursor-default' : ''}`}
              >
                <Users size={11} className="shrink-0" />
                <span>{group.name}{group.studentsCount !== undefined ? ` · ${group.studentsCount} alumnos` : ''}</span>
                {!readOnly && isEditing && (
                  <button
                    type="button"
                    onClick={() => removeGroup(group.id)}
                    className="ml-0.5 rounded hover:bg-brand-primary/10 p-0.5 transition-colors"
                    aria-label="Eliminar clase"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
            {localData.groups.length === 0 && (
              <span className="text-xs text-text-muted m-auto">No hay clases asignadas</span>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="flex-1 flex flex-col gap-3">
          <h3 className="text-sm font-medium font-sans text-text-main">Etiquetas</h3>

          {isEditing && (
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-bg-card border border-border-line rounded-lg px-3 h-9 focus-within:ring-2 focus-within:ring-brand-primary/30">
                <Tag size={12} className="text-brand-primary shrink-0" />
                <input
                  ref={tagInputRef}
                  type="text"
                  value={tagInput}
                  onChange={e => {
                    const val = e.target.value;
                    setTagInput(val);
                    const normalized = val.trim().toLowerCase().replace(/\s+/g, '-');
                    setTagOpen(normalized.length > 0 && !localData.tags.includes(normalized));
                  }}
                  onKeyDown={handleTagKeyDown}
                  onFocus={() => {
                    const normalized = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
                    if (normalized && !localData.tags.includes(normalized)) setTagOpen(true);
                  }}
                  onBlur={() => setTimeout(() => setTagOpen(false), 150)}
                  placeholder="Añadir etiqueta..."
                  className="flex-1 text-xs outline-none bg-transparent text-text-main placeholder:text-text-muted"
                  maxLength={50}
                />
              </div>
              {tagOpen && (
                <div className="absolute z-50 top-full mt-1 w-full bg-bg-card border border-border-line rounded-lg shadow-lg overflow-hidden">
                  <button
                    type="button"
                    onMouseDown={e => { e.preventDefault(); addTag(); }}
                    className="w-full text-left px-3 py-2.5 text-sm text-text-main hover:bg-bg-app flex items-center gap-2 transition-colors"
                  >
                    <Plus size={13} className="text-brand-primary shrink-0" />
                    <span>Crear <span className="font-medium">#{tagInput.trim().toLowerCase().replace(/\s+/g, '-')}</span></span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 bg-bg-card p-3 rounded-lg border border-border-line min-h-12">
            {localData.tags.map(tag => (
              <Badge
                key={tag}
                label={`#${tag}`}
                className={isEditing ? 'cursor-pointer hover:bg-state-error-subtle hover:text-state-error' : ''}
                onClick={() => isEditing && removeTag(tag)}
                title={isEditing ? 'Clic para eliminar' : ''}
              />
            ))}
            {localData.tags.length === 0 && (
              <span className="text-xs text-text-muted m-auto">Sin etiquetas</span>
            )}
          </div>
        </div>

      </div>

      {/* ── Lista de juegos ────────────────────────────────────────────────── */}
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
              <div key={game.id} className="shrink-0">
                <GameListItem
                  variant="normal"
                  title={game.name}
                  icon={getGameIcon(game.icon, 32)}
                  color={game.color ? game.color : '00519f'}
                  params={{
                    riskRules: game.riskRules ?? [],
                    xp:        game.xp ?? null,
                  }}
                  readOnly={readOnly}
                  onDelete={readOnly ? undefined : () => onDeleteGame?.(game.id)}
                  onSave={readOnly ? undefined : (params) => onUpdateGame?.(game.id, params)}
                />
              </div>
            ))
          ) : (
            <div className="w-full py-10 flex flex-col items-center justify-center text-text-muted bg-bg-app rounded-xl border border-dashed border-border-line">
              <Search size={24} className="mb-2 opacity-50" />
              <p className="text-sm">No se encontraron juegos.</p>
            </div>
          )}
        </div>

      </div>
      {!readOnly && onDeleteCollection && (
        <Button
          variant="danger"
          icon={<Trash2 size={16} />}
          onClick={onDeleteCollection}
          aria-label="Borrar colección"
        >
          Eliminar colección
        </Button>
      )}

    </Card>
  );
};

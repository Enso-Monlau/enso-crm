import React, { useState } from 'react';
import { Package, Plus, ChevronDown, ChevronUp, Trash2, Trophy, Clock, Gauge, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
// GameParams es la fuente de verdad — se re-exporta para conveniencia
export type { GameParams } from '@/Components/games/registry';
import type { GameParams } from '@/Components/games/registry';

// ─── Presets de dificultad ────────────────────────────────────────────────────
// Seleccionar un nivel rellena todos los campos automáticamente.
// El SOP puede ajustar los valores individualmente después.

export type DifficultyLevel = 'Baja' | 'Media' | 'Alta';

export const DIFFICULTY_PRESETS: Record<DifficultyLevel, GameParams> = {
    Baja:  { minErrors: 10, maxErrors: 30, minTime: 60,  maxTime: 180, xp: 50  },
    Media: { minErrors: 5,  maxErrors: 15, minTime: 90,  maxTime: 240, xp: 100 },
    Alta:  { minErrors: 0,  maxErrors: 8,  minTime: 120, maxTime: 360, xp: 150 },
};

export type GameListVariant = 'reduced' | 'normal';

interface GameListItemProps {
    variant?:  GameListVariant;
    title:     string;
    icon?:     React.ReactNode;
    params?:   GameParams;
    readOnly?: boolean;
    onAdd?:    () => void;
    onSave?:   (params: GameParams) => void;
    onDelete?: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function detectDifficulty(p: GameParams): DifficultyLevel | null {
    for (const [level, preset] of Object.entries(DIFFICULTY_PRESETS) as [DifficultyLevel, GameParams][]) {
        if (
            p.minErrors === preset.minErrors &&
            p.maxErrors === preset.maxErrors &&
            p.minTime   === preset.minTime   &&
            p.maxTime   === preset.maxTime   &&
            p.xp        === preset.xp
        ) return level;
    }
    return null;
}

function numOrNull(v: string): number | null {
    const n = parseInt(v, 10);
    return isNaN(n) ? null : n;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const GameListItem: React.FC<GameListItemProps> = ({
    variant  = 'normal',
    title,
    icon     = <Package size={40} />,
    params: initialParams,
    readOnly = false,
    onAdd,
    onSave,
    onDelete,
}) => {
    const defaultParams: GameParams = { minErrors: null, maxErrors: null, minTime: null, maxTime: null, xp: null };
    const [params, setParams]         = useState<GameParams>(initialParams ?? defaultParams);
    const [isExpanded, setIsExpanded] = useState(false);

    const activeDifficulty = detectDifficulty(params);

    const update = (next: GameParams) => {
        setParams(next);
        onSave?.(next);
    };

    const applyPreset = (level: DifficultyLevel) => {
        update({ ...DIFFICULTY_PRESETS[level] });
    };

    const set = (field: keyof GameParams) => (e: React.ChangeEvent<HTMLInputElement>) => {
        update({ ...params, [field]: numOrNull(e.target.value) });
    };

    const baseStyles = "w-full bg-bg-card rounded-lg shadow-sm border border-border-line overflow-hidden transition-all duration-300";

    const Header = (
        <div className="w-full p-4 flex justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <div className="text-brand-primary bg-brand-surface p-2 rounded-lg">
                    {icon}
                </div>
                <div className="flex flex-col gap-0.5">
                    <h3 className="text-base font-bold font-sans text-text-main">{title}</h3>
                    {activeDifficulty && (
                        <span className="text-xs text-text-muted font-sans">
                            Dificultad: {activeDifficulty} · {params.xp ?? '—'} XP
                        </span>
                    )}
                </div>
            </div>

            {variant === 'reduced' ? (
                <Button
                    variant="secondary"
                    icon={<Plus size={18} />}
                    onClick={onAdd}
                    className="w-10 h-10 px-0 justify-center"
                />
            ) : (
                <Button
                    variant="secondary"
                    icon={isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-10 h-10 px-0 justify-center"
                />
            )}
        </div>
    );

    if (variant === 'reduced') {
        return <div className={baseStyles}>{Header}</div>;
    }

    return (
        <div className={`${baseStyles} ${isExpanded ? 'shadow-md' : ''}`}>
            {Header}

            {isExpanded && (
                <div className="px-6 pb-6 pt-4 border-t border-border-line bg-bg-app/20 flex flex-col gap-6">

                    {/* Presets de dificultad */}
                    {!readOnly && (
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-text-body flex items-center gap-2">
                                <Gauge size={14} /> Dificultad rápida
                            </label>
                            <div className="bg-bg-app p-1 rounded-lg flex gap-1">
                                {(['Baja', 'Media', 'Alta'] as DifficultyLevel[]).map((lvl) => (
                                    <button
                                        key={lvl}
                                        type="button"
                                        onClick={() => applyPreset(lvl)}
                                        className={`flex-1 py-1.5 text-xs rounded-md transition-all font-sans ${
                                            activeDifficulty === lvl
                                                ? 'bg-brand-primary text-white font-bold shadow-sm'
                                                : 'text-text-muted hover:text-text-body hover:bg-bg-card'
                                        }`}
                                    >
                                        {lvl}
                                    </button>
                                ))}
                            </div>
                            <p className="text-xs text-text-muted font-sans">
                                Seleccionar un nivel rellena los campos automáticamente. Puedes ajustarlos a continuación.
                            </p>
                        </div>
                    )}

                    {/* Campos de configuración */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                        {/* Errores mínimos */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-text-body flex items-center gap-1.5">
                                <AlertCircle size={13} /> Errores mín.
                            </label>
                            <div className="flex outline outline-border-line rounded-lg overflow-hidden h-10">
                                <input
                                    type="number"
                                    min={0}
                                    value={params.minErrors ?? ''}
                                    onChange={set('minErrors')}
                                    readOnly={readOnly}
                                    disabled={readOnly}
                                    placeholder="—"
                                    className="flex-1 px-3 text-sm outline-none bg-bg-card disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                />
                            </div>
                        </div>

                        {/* Errores máximos */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-text-body flex items-center gap-1.5">
                                <AlertCircle size={13} className="text-state-error" /> Errores máx.
                            </label>
                            <div className="flex outline outline-border-line rounded-lg overflow-hidden h-10">
                                <input
                                    type="number"
                                    min={0}
                                    value={params.maxErrors ?? ''}
                                    onChange={set('maxErrors')}
                                    readOnly={readOnly}
                                    disabled={readOnly}
                                    placeholder="—"
                                    className="flex-1 px-3 text-sm outline-none bg-bg-card disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                />
                            </div>
                        </div>

                        {/* Tiempo mínimo */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-text-body flex items-center gap-1.5">
                                <Clock size={13} /> Tiempo mín.
                            </label>
                            <div className="flex outline outline-border-line rounded-lg overflow-hidden h-10">
                                <input
                                    type="number"
                                    min={0}
                                    value={params.minTime ?? ''}
                                    onChange={set('minTime')}
                                    readOnly={readOnly}
                                    disabled={readOnly}
                                    placeholder="—"
                                    className="flex-1 px-3 text-sm outline-none bg-bg-card disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                />
                                <span className="bg-bg-app px-2 flex items-center text-xs text-text-muted border-l border-border-line font-mono">SEG</span>
                            </div>
                        </div>

                        {/* Tiempo máximo */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-medium text-text-body flex items-center gap-1.5">
                                <Clock size={13} className="text-state-error" /> Tiempo máx.
                            </label>
                            <div className="flex outline outline-border-line rounded-lg overflow-hidden h-10">
                                <input
                                    type="number"
                                    min={0}
                                    value={params.maxTime ?? ''}
                                    onChange={set('maxTime')}
                                    readOnly={readOnly}
                                    disabled={readOnly}
                                    placeholder="—"
                                    className="flex-1 px-3 text-sm outline-none bg-bg-card disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                />
                                <span className="bg-bg-app px-2 flex items-center text-xs text-text-muted border-l border-border-line font-mono">SEG</span>
                            </div>
                        </div>

                    </div>

                    {/* XP */}
                    <div className="flex flex-col gap-2 max-w-48">
                        <label className="text-xs font-medium text-text-body flex items-center gap-1.5">
                            <Trophy size={13} className="text-brand-primary" /> Recompensa XP
                        </label>
                        <div className="flex outline outline-border-line rounded-lg overflow-hidden h-10">
                            <input
                                type="number"
                                min={0}
                                value={params.xp ?? ''}
                                onChange={set('xp')}
                                readOnly={readOnly}
                                disabled={readOnly}
                                placeholder="—"
                                className="flex-1 px-3 text-sm outline-none font-bold text-brand-primary bg-bg-card disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                            />
                            <span className="bg-brand-surface px-3 flex items-center text-xs text-brand-primary font-bold border-l border-border-line">XP</span>
                        </div>
                    </div>

                    {/* Botón eliminar */}
                    {!readOnly && onDelete && (
                        <div className="flex justify-end pt-2 border-t border-border-line/50">
                            <Button variant="danger" icon={<Trash2 size={16} />} onClick={onDelete}>
                                Eliminar
                            </Button>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
};

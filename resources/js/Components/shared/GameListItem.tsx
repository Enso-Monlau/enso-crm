import React, { useState } from 'react';
import { Package, Plus, ChevronDown, ChevronUp, Trash2, Trophy, Clock, AlertCircle, ShieldAlert } from 'lucide-react';
import { Button } from '../ui/Button';
export type { GameParams } from '@/Components/games/registry';
import type { GameParams, RiskLevel, RiskRule } from '@/Components/games/registry';

// ─── Configuración visual de cada nivel ──────────────────────────────────────

const LEVEL_META: Record<RiskLevel, { label: string; dot: string; row: string; badge: string }> = {
    alto:  { label: 'Alto',  dot: 'bg-state-error',   row: 'bg-state-error-subtle/30',   badge: 'text-state-error  bg-state-error-subtle'  },
    medio: { label: 'Medio', dot: 'bg-state-warning',  row: 'bg-state-warning-subtle/30', badge: 'text-state-warning bg-state-warning-subtle' },
    bajo:  { label: 'Bajo',  dot: 'bg-state-success',  row: 'bg-state-success-subtle/30', badge: 'text-state-success bg-state-success-subtle' },
};

const LEVELS: RiskLevel[] = ['alto', 'medio', 'bajo'];

// ─── Tipos ────────────────────────────────────────────────────────────────────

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
    color?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function emptyRule(level: RiskLevel): RiskRule {
    return { level, minTime: null, maxTime: null, minErrors: null, maxErrors: null };
}

function toRuleMap(rules: unknown): Record<RiskLevel, RiskRule> {
    const map: Record<RiskLevel, RiskRule> = {
        alto:  emptyRule('alto'),
        medio: emptyRule('medio'),
        bajo:  emptyRule('bajo'),
    };
    if (!Array.isArray(rules)) return map;
    for (const r of rules as RiskRule[]) map[r.level] = r;
    return map;
}

function numOrNull(v: string): number | null {
    const n = parseInt(v, 10);
    return isNaN(n) ? null : n;
}

function hasAnyRule(rules: unknown): boolean {
    if (!Array.isArray(rules)) return false;
    return rules.some(r => r.minTime !== null || r.maxTime !== null || r.minErrors !== null || r.maxErrors !== null);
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
    color = '00519f',
}) => {
    const defaultParams: GameParams = { riskRules: [], xp: null };
    const safeInitial: GameParams = {
        riskRules: Array.isArray(initialParams?.riskRules) ? initialParams.riskRules : [],
        xp: initialParams?.xp ?? null,
    };
    const [params, setParams]         = useState<GameParams>(initialParams ? safeInitial : defaultParams);
    const [ruleMap, setRuleMap]       = useState<Record<RiskLevel, RiskRule>>(
        () => toRuleMap(safeInitial.riskRules)
    );
    const [isExpanded, setIsExpanded] = useState(false);

    const configured = hasAnyRule(params.riskRules);

    const commit = (nextMap: Record<RiskLevel, RiskRule>, xp: number | null) => {
        const next: GameParams = { riskRules: LEVELS.map(l => nextMap[l]), xp };
        setParams(next);
        onSave?.(next);
    };

    const setField = (level: RiskLevel, field: keyof Omit<RiskRule, 'level'>) =>
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const next = { ...ruleMap, [level]: { ...ruleMap[level], [field]: numOrNull(e.target.value) } };
            setRuleMap(next);
            commit(next, params.xp);
        };

    const setXp = (e: React.ChangeEvent<HTMLInputElement>) => {
        const xp = numOrNull(e.target.value);
        setParams(p => ({ ...p, xp }));
        onSave?.({ riskRules: LEVELS.map(l => ruleMap[l]), xp });
    };

    const baseStyles = "w-full bg-bg-card rounded-lg shadow-sm border border-border-line overflow-hidden transition-all duration-300";
    
    const hexColor = color.startsWith('#') ? color : `#${color}`;

    const Header = (
        <div className="w-full p-4 flex justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <div className="bg-brand-surface p-2 rounded-lg" style={{ color: hexColor }}>
                    {icon}
                </div>
                <div className="flex flex-col gap-0.5">
                    <h3 className="text-base font-bold font-sans text-text-main">{title}</h3>
                    <span className="text-xs text-text-muted font-sans">
                        {configured ? 'Umbrales configurados' : 'Sin umbrales de riesgo'}
                        {params.xp !== null ? ` · ${params.xp} XP` : ''}
                    </span>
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

                    {/* Tabla de umbrales de riesgo */}
                    <div className="flex flex-col gap-3">
                        <label className="text-xs font-medium text-text-body flex items-center gap-2">
                            <ShieldAlert size={14} /> Umbrales de riesgo
                        </label>
                        <p className="text-xs text-text-muted font-sans -mt-1">
                            Define qué combinación de tiempo y errores corresponde a cada nivel. Deja vacío para ignorar esa cota.
                        </p>

                        {/* Cabecera de columnas */}
                        <div className="grid grid-cols-[100px_1fr_1fr_1fr_1fr] gap-2 px-3">
                            <div />
                            <div className="flex items-center gap-1 text-xs text-text-muted font-medium">
                                <Clock size={11} /> Tiempo desde (s)
                            </div>
                            <div className="flex items-center gap-1 text-xs text-text-muted font-medium">
                                <Clock size={11} /> Tiempo hasta (s)
                            </div>
                            <div className="flex items-center gap-1 text-xs text-text-muted font-medium">
                                <AlertCircle size={11} /> Errores desde
                            </div>
                            <div className="flex items-center gap-1 text-xs text-text-muted font-medium">
                                <AlertCircle size={11} /> Errores hasta
                            </div>
                        </div>

                        {/* Filas de niveles */}
                        {LEVELS.map((level) => {
                            const meta = LEVEL_META[level];
                            const rule = ruleMap[level];
                            return (
                                <div
                                    key={level}
                                    className={`grid grid-cols-[100px_1fr_1fr_1fr_1fr] gap-2 items-center p-3 rounded-lg ${meta.row}`}
                                >
                                    {/* Badge de nivel */}
                                    <div className={`flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-md w-fit ${meta.badge}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                        {meta.label}
                                    </div>

                                    {/* minTime */}
                                    <input
                                        type="number"
                                        min={0}
                                        value={rule.minTime ?? ''}
                                        onChange={setField(level, 'minTime')}
                                        readOnly={readOnly}
                                        disabled={readOnly}
                                        placeholder="—"
                                        className="w-full h-9 px-3 text-sm rounded-md border border-border-line bg-bg-card outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                    />

                                    {/* maxTime */}
                                    <input
                                        type="number"
                                        min={0}
                                        value={rule.maxTime ?? ''}
                                        onChange={setField(level, 'maxTime')}
                                        readOnly={readOnly}
                                        disabled={readOnly}
                                        placeholder="—"
                                        className="w-full h-9 px-3 text-sm rounded-md border border-border-line bg-bg-card outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                    />

                                    {/* minErrors */}
                                    <input
                                        type="number"
                                        min={0}
                                        value={rule.minErrors ?? ''}
                                        onChange={setField(level, 'minErrors')}
                                        readOnly={readOnly}
                                        disabled={readOnly}
                                        placeholder="—"
                                        className="w-full h-9 px-3 text-sm rounded-md border border-border-line bg-bg-card outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                    />

                                    {/* maxErrors */}
                                    <input
                                        type="number"
                                        min={0}
                                        value={rule.maxErrors ?? ''}
                                        onChange={setField(level, 'maxErrors')}
                                        readOnly={readOnly}
                                        disabled={readOnly}
                                        placeholder="—"
                                        className="w-full h-9 px-3 text-sm rounded-md border border-border-line bg-bg-card outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:text-text-muted disabled:cursor-default disabled:bg-transparent"
                                    />
                                </div>
                            );
                        })}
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
                                onChange={setXp}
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

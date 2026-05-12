import React, { useState } from 'react';
import { SegmentedControl } from '../shared/SegmentedControl';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface ActivityEntry {
    id: string;
    gameName: string;
    subtitle: string;
    xp?: number | null;
    points: number;
    pointsVariant: 'complete' | 'partial' | 'incomplete';
    dotColor: string;
}

interface RecentActivityListProps {
    weekEntries: ActivityEntry[];
    monthEntries: ActivityEntry[];
    className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const pointsBadgeStyles: Record<ActivityEntry['pointsVariant'], string> = {
    complete:   'bg-state-success-subtle text-state-success',
    partial:    'bg-state-warning-subtle text-state-warning',
    incomplete: 'bg-bg-app text-text-muted',
};

// ─── Componente ───────────────────────────────────────────────────────────────

export const RecentActivityList: React.FC<RecentActivityListProps> = ({
    weekEntries,
    monthEntries,
    className = '',
}) => {
    const [period, setPeriod] = useState('week');

    const entries = period === 'week' ? weekEntries : monthEntries;

    return (
        <div className={`w-full flex flex-col gap-4 ${className}`}>

            {/* Cabecera */}
            <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-text-main font-sans">
                    Actividad reciente
                </h3>
                <SegmentedControl
                    value={period}
                    onChange={setPeriod}
                    options={[
                        { value: 'week',  label: 'Semana' },
                        { value: 'month', label: 'Mes'    },
                    ]}
                />
            </div>

            {/* Lista */}
            {entries.length > 0 ? (
                <div className="flex flex-col gap-2">
                    {entries.map((entry) => (
                        <div
                            key={entry.id}
                            className="flex items-center gap-4 bg-bg-card rounded-lg px-4 py-3.5 border border-border-line"
                        >
                            {/* Dot de color */}
                            <div
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: entry.dotColor }}
                            />

                            {/* Info */}
                            <div className="flex flex-col flex-1 min-w-0">
                                <span className="text-sm font-semibold text-text-main font-sans truncate">
                                    {entry.gameName}
                                </span>
                                <span className="text-xs text-text-muted font-sans">
                                    {entry.subtitle}
                                </span>
                            </div>

                            {/* XP o puntos */}
                            {entry.xp != null && entry.xp > 0 ? (
                                <span className="text-sm font-bold font-sans px-3 py-1 rounded-full shrink-0 bg-brand-surface text-brand-primary">
                                    +{entry.xp} XP
                                </span>
                            ) : (
                                <span className={`
                                    text-sm font-bold font-sans px-3 py-1 rounded-full shrink-0
                                    ${pointsBadgeStyles[entry.pointsVariant]}
                                `}>
                                    +{entry.points} pts
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="py-10 text-center text-text-muted text-sm italic">
                    Sin actividad en este período
                </div>
            )}
        </div>
    );
};
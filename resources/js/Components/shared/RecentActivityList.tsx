import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface ActivityEntry {
    id: string;
    gameName: string;
    subtitle: string;
    xp?: number | null;
    dotColor: string;
}

interface RecentActivityListProps {
    entries?: ActivityEntry[];
    className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

// ─── Componente ───────────────────────────────────────────────────────────────

export const RecentActivityList: React.FC<RecentActivityListProps> = ({
    entries = [],
    className = '',
}) => {

    return (
        <div className={`w-full flex flex-col gap-4 ${className}`}>

            {/* Cabecera */}
            <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-text-main font-sans">
                    Actividad reciente
                </h3>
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
                            {entry.xp != null && (
                                <div className="flex items-center gap-1.5 text-brand-primary font-bold font-sans text-sm bg-white px-3 py-1 rounded-full shadow-sm">
                                    <Trophy size={14} />
                                    +{entry.xp} XP
                                </div>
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
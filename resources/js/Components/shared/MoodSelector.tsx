import React, { useState } from 'react';
import {Angry, Meh, Smile, Laugh} from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type MoodValue = 'bad' | 'regular' | 'good' | 'great';

interface MoodOption {
    value: MoodValue;
    label: string;
    face: React.ReactNode;
}

interface MoodSelectorProps {
    initialMood?: MoodValue | null;
    onSelect: (mood: MoodValue) => void;
    className?: string;
}

// ─── SVG Faces ───────────────────────────────────────────────────────────────


const MOODS: MoodOption[] = [
    { value: 'bad',     label: 'Mal',    face: <Angry />     },
    { value: 'regular', label: 'Regular', face: <Meh /> },
    { value: 'good',    label: 'Bien',   face: <Smile />    },
    { value: 'great',   label: 'Genial', face: <Laugh />   },
];

// ─── Componente ───────────────────────────────────────────────────────────────

export const MoodSelector: React.FC<MoodSelectorProps> = ({
    initialMood = null,
    onSelect,
    className = '',
}) => {
    const [selected, setSelected] = useState<MoodValue | null>(initialMood);

    const handleSelect = (mood: MoodValue) => {
        setSelected(mood);
        onSelect(mood); // auto-save
    };

    return (
        <div className={`w-full bg-bg-card rounded-2xl border border-border-line px-6 py-5 ${className}`}>
            <p className="text-sm text-text-body font-sans mb-5">¿Cómo te sientes hoy?</p>

            <div className="flex items-center gap-1">
                {MOODS.map((mood, i) => (
                    <React.Fragment key={mood.value}>
                        <button
                            type="button"
                            onClick={() => handleSelect(mood.value)}
                            className={`
                                flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-lg
                                border-[1.5px] transition-all duration-150
                                ${selected === mood.value
                                    ? 'bg-brand-surface border-brand-primary'
                                    : 'border-transparent hover:bg-brand-surface/50'
                                }
                            `}
                        >
                            <div className="w-11 h-11 rounded-full bg-brand-surface text-brand-primary flex items-center justify-center">
                                {mood.face}
                            </div>
                            <span className={`text-xs font-sans transition-colors ${
                                selected === mood.value
                                    ? 'text-brand-primary font-medium'
                                    : 'text-text-muted'
                            }`}>
                                {mood.label}
                            </span>
                        </button>

                        {i < MOODS.length - 1 && (
                            <div className="flex-1 h-px bg-brand-surface mx-1" />
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};
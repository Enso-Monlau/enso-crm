import React, { useState } from 'react';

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

const FaceBad = () => (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="13" r="12" fill="#F2F0FF"/>
        <circle cx="9.5" cy="11" r="1.5" fill="#5D44A6"/>
        <circle cx="16.5" cy="11" r="1.5" fill="#5D44A6"/>
        <path d="M9 17c1-2 7-2 8 0" stroke="#5D44A6" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
);

const FaceRegular = () => (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="13" r="12" fill="#F2F0FF"/>
        <circle cx="9.5" cy="11" r="1.5" fill="#5D44A6"/>
        <circle cx="16.5" cy="11" r="1.5" fill="#5D44A6"/>
        <path d="M9.5 16.5h7" stroke="#5D44A6" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
);

const FaceGood = () => (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="13" r="12" fill="#F2F0FF"/>
        <circle cx="9.5" cy="11" r="1.5" fill="#5D44A6"/>
        <circle cx="16.5" cy="11" r="1.5" fill="#5D44A6"/>
        <path d="M9 15c1 2.5 7 2.5 8 0" stroke="#5D44A6" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
);

const FaceGreat = () => (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <circle cx="13" cy="13" r="12" fill="#F2F0FF"/>
        <circle cx="9.5" cy="10.5" r="1.5" fill="#5D44A6"/>
        <circle cx="16.5" cy="10.5" r="1.5" fill="#5D44A6"/>
        <path d="M8.5 14.5c1.5 4 7.5 4 9 0" stroke="#5D44A6" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M10.5 9.5c.5-1 1.5-1.5 2.5-1.5s2 .5 2.5 1.5" stroke="#5D44A6" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
);

const MOODS: MoodOption[] = [
    { value: 'bad',     label: 'Mal',    face: <FaceBad />     },
    { value: 'regular', label: 'Regular', face: <FaceRegular /> },
    { value: 'good',    label: 'Bien',   face: <FaceGood />    },
    { value: 'great',   label: 'Genial', face: <FaceGreat />   },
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
                                flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-xl
                                border-[1.5px] transition-all duration-150
                                ${selected === mood.value
                                    ? 'bg-brand-surface border-brand-primary'
                                    : 'border-transparent hover:bg-brand-surface/50'
                                }
                            `}
                        >
                            <div className="w-11 h-11 rounded-full bg-brand-surface flex items-center justify-center">
                                {mood.face}
                            </div>
                            <span className={`text-[11px] font-sans transition-colors ${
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
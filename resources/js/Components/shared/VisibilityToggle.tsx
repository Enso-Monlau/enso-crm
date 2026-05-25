import { Lock, LockOpen } from "lucide-react";

interface VisibilityToggleProps {
    value: boolean; // true = private
    onChange: (value: boolean) => void;
    privateLabel?: string;
    publicLabel?: string;
}

export function VisibilityToggle({
    value,
    onChange,
    privateLabel  = "Privado",
    publicLabel   = "Visible para el equipo",
}: VisibilityToggleProps) {
    return (
        <button
            type="button"
            onClick={() => onChange(!value)}
            className={`self-start flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-200 ${
                value
                    ? "border-border-line bg-bg-app text-text-muted hover:border-text-muted"
                    : "border-brand-primary bg-brand-surface text-brand-primary"
            }`}
        >
            <span className={`transition-transform duration-300 ${value ? "rotate-0" : "rotate-12"}`}>
                {value ? <Lock size={15} /> : <LockOpen size={15} />}
            </span>
            <span className="text-sm font-medium font-sans leading-none">
                {value ? privateLabel : publicLabel}
            </span>
        </button>
    );
}

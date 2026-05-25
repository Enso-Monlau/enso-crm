import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
    onClick: () => void;
    className?: string;
}

export function BackButton({ onClick, className }: BackButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-9 h-9 rounded-lg border border-border-line bg-bg-card flex items-center justify-center text-text-muted hover:text-text-main hover:border-text-muted transition-colors ${className ?? ""}`}
        >
            <ArrowLeft size={16} />
        </button>
    );
}

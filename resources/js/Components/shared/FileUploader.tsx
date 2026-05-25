import { useRef } from "react";
import { FileText, Paperclip, X } from "lucide-react";

interface FileUploaderProps {
    file: File | null;
    onFileChange: (file: File | null) => void;
    accept?: string;
    label?: string;
    hint?: string;
    error?: string;
}

export function FileUploader({
    file,
    onFileChange,
    accept = "application/pdf",
    label = "Adjuntar PDF",
    hint  = "Seleccionar PDF (máx. 10 MB)",
    error,
}: FileUploaderProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    const clear = () => {
        onFileChange(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    return (
        <div className="flex flex-col gap-2">
            {label && <span className="text-sm font-medium text-text-body font-sans">{label}</span>}

            {file ? (
                <div className="flex items-center justify-between px-4 py-3 bg-brand-surface outline-1 -outline-offset-1 outline-brand-primary/30 rounded-xl">
                    <div className="flex items-center gap-3 min-w-0">
                        <FileText size={16} className="text-brand-primary shrink-0" />
                        <span className="text-sm font-semibold text-brand-primary truncate">{file.name}</span>
                    </div>
                    <button
                        type="button"
                        onClick={clear}
                        className="text-brand-primary/60 hover:text-brand-primary transition-colors shrink-0 p-1 rounded"
                    >
                        <X size={15} />
                    </button>
                </div>
            ) : (
                <label className="flex items-center gap-3 px-4 py-3 bg-bg-app rounded-xl border border-dashed border-border-line cursor-pointer hover:bg-bg-card hover:border-brand-primary transition-colors">
                    <Paperclip size={16} className="text-text-muted shrink-0" />
                    <span className="text-sm text-text-muted font-sans">{hint}</span>
                    <input
                        ref={inputRef}
                        type="file"
                        accept={accept}
                        className="hidden"
                        onChange={e => onFileChange(e.target.files?.[0] ?? null)}
                    />
                </label>
            )}

            {error && <span className="text-xs text-state-error font-sans">{error}</span>}
        </div>
    );
}

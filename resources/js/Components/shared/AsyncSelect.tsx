import React, { useState, useEffect, useRef } from "react";
import { XCircle, Loader2, ChevronDown, Search, ExternalLink } from "lucide-react";

export interface AsyncOption {
    value: string;
    label: string;
    meta?: Record<string, unknown>;
}

interface AsyncSelectProps {
    label?: string;
    placeholder?: string;
    helperText?: string;
    icon?: React.ReactNode;
    value?: string;
    initialDisplayValue?: string;
    onChange: (value: string, option?: AsyncOption) => void;
    onNavigate?: (value: string) => void;
    loadOptions: (query: string) => Promise<AsyncOption[]>;
    disabled?: boolean;
}

export const AsyncSelect: React.FC<AsyncSelectProps> = ({
    label,
    placeholder = "Search...",
    helperText,
    icon,
    value,
    initialDisplayValue = "",
    onChange,
    onNavigate,
    loadOptions,
    disabled = false,
}) => {
    const [inputValue, setInputValue] = useState(initialDisplayValue);
    const [options, setOptions]       = useState<AsyncOption[]>([]);
    const [loading, setLoading]       = useState(false);
    const [isOpen, setIsOpen]         = useState(false);

    const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (initialDisplayValue) setInputValue(initialDisplayValue);
    }, [initialDisplayValue]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                if (!value) setInputValue("");
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [value]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const text = e.target.value;
        setInputValue(text);
        setIsOpen(true);

        if (text === "") {
            onChange("");
            setOptions([]);
            return;
        }

        if (debounceRef.current) clearTimeout(debounceRef.current);

        setLoading(true);
        debounceRef.current = setTimeout(async () => {
            try {
                const results = await loadOptions(text);
                setOptions(results);
            } catch (err) {
                console.error("AsyncSelect error:", err);
                setOptions([]);
            } finally {
                setLoading(false);
            }
        }, 300);
    };

    const handleSelect = (option: AsyncOption) => {
        setInputValue(option.label);
        onChange(option.value, option);
        setIsOpen(false);
        setOptions([]);
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        setInputValue("");
        onChange("");
        setOptions([]);
        setIsOpen(false);
    };

    return (
        <div
            className="w-full relative inline-flex flex-col justify-center items-start gap-1.5 font-sans"
            ref={containerRef}
        >
            {label && (
                <div className="text-text-main text-sm font-medium">{label}</div>
            )}

            <div
                className={`
                    self-stretch h-10 px-3 bg-bg-card rounded-md
                    shadow-sm
                    outline-1 -outline-offset-1 inline-flex items-center gap-3.5 relative
                    transition-all duration-200
                    ${isOpen
                        ? 'outline-brand-primary ring-1 ring-brand-primary'
                        : 'outline-border-line'
                    }
                    ${disabled ? 'bg-bg-app cursor-not-allowed opacity-75' : ''}
                `}
            >
                {/* Icono izquierdo */}
                <div className="w-7 h-7 relative flex justify-center items-center shrink-0">
                    <div className="w-7 h-7 absolute bg-bg-app rounded-full" />
                    <span className="shrink-0 text-text-muted relative z-10">
                        {icon || <Search size={14} />}
                    </span>
                </div>

                <input
                    type="text"
                    value={inputValue}
                    onChange={handleInputChange}
                    onFocus={() => {
                        if (isOpen) return;
                        if (options.length > 0) { setIsOpen(true); return; }
                        if (debounceRef.current) clearTimeout(debounceRef.current);
                        setLoading(true);
                        debounceRef.current = setTimeout(async () => {
                            try {
                                const results = await loadOptions(inputValue || '');
                                setOptions(results);
                                if (results.length > 0) setIsOpen(true);
                            } catch {
                                setOptions([]);
                            } finally {
                                setLoading(false);
                            }
                        }, 0);
                    }}
                    placeholder={placeholder}
                    disabled={disabled}
                    className="flex-1 h-full w-full bg-transparent border-none outline-none text-text-main text-sm font-normal placeholder:text-text-muted"
                />

                {/* Iconos derechos */}
                <div className="flex items-center gap-1 shrink-0">
                    {loading && (
                        <Loader2 className="w-4 h-4 text-brand-primary animate-spin" />
                    )}

                    {!loading && value && onNavigate && (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onNavigate(value); }}
                            className="p-1 text-text-muted hover:text-brand-primary transition-colors cursor-pointer"
                            title="Ir al elemento seleccionado"
                        >
                            <ExternalLink className="w-4 h-4" />
                        </button>
                    )}

                    {!loading && inputValue && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="p-1 text-text-muted/50 hover:text-brand-primary transition-colors"
                        >
                            <XCircle className="w-4 h-4" />
                        </button>
                    )}

                    {!loading && !inputValue && (
                        <ChevronDown className="w-4 h-4 text-text-muted/50 mx-1" />
                    )}
                </div>
            </div>

            {/* Dropdown de resultados */}
            {isOpen && options.length > 0 && (
                <div className="absolute top-[calc(100%+4px)] left-0 w-full bg-bg-card rounded-md shadow-lg border border-border-line py-1 z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1">
                    {options.map((opt) => (
                        <button
                            type="button"
                            key={opt.value}
                            onClick={() => handleSelect(opt)}
                            className="w-full text-left px-4 py-2.5 text-sm text-text-body hover:bg-bg-app hover:text-brand-primary transition-colors flex items-center justify-between gap-3"
                        >
                            <div className="flex flex-col gap-0.5 min-w-0">
                                <div className="flex items-center gap-2">
                                    {!!opt.meta?.id && (
                                        <span className="text-xs text-text-muted font-mono shrink-0">
                                            #{String(opt.meta.id)}
                                        </span>
                                    )}
                                    <span className="font-medium truncate">{opt.label}</span>
                                </div>
                                {!!opt.meta?.email && (
                                    <span className="text-xs text-text-muted truncate">
                                        {String(opt.meta.email)}
                                    </span>
                                )}
                            </div>
                            {opt.value === value && (
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Sin resultados */}
            {isOpen && !loading && inputValue && options.length === 0 && (
                <div className="absolute top-[calc(100%+4px)] left-0 w-full bg-bg-card rounded-md shadow-lg border border-border-line p-3 text-center z-50">
                    <span className="text-xs text-text-muted">Sin resultados</span>
                </div>
            )}

            {helperText && (
                <div className="text-text-muted text-xs font-normal">{helperText}</div>
            )}
        </div>
    );
};
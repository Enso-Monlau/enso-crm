import { useState, useRef, useEffect } from "react";
import { Search, BookOpen, Loader2 } from "lucide-react";

export interface CollectionSearchResult {
    id: string;
    name: string;
    dueDate: string | null;
}

interface CollectionSearchProps {
    onPick: (c: CollectionSearchResult) => void;
    excludeIds?: string[];
    placeholder?: string;
}

export function CollectionSearch({ onPick, excludeIds = [], placeholder = "Buscar colección..." }: CollectionSearchProps) {
    const [query, setQuery]     = useState("");
    const [results, setResults] = useState<CollectionSearchResult[]>([]);
    const [open, setOpen]       = useState(false);
    const [loading, setLoading] = useState(false);
    const hasTyped              = useRef(false);
    const timeout               = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const wrapRef               = useRef<HTMLDivElement>(null);

    const fetchResults = async (q: string) => {
        setLoading(true);
        try {
            const res  = await fetch(`/api/collections/search?q=${encodeURIComponent(q)}`);
            const data: { value: string; label: string; meta?: { dueDate?: string } }[] = await res.json();
            setResults(data.map(d => ({ id: d.value, name: d.label, dueDate: d.meta?.dueDate ?? null })));
            setOpen(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!hasTyped.current) return;
        clearTimeout(timeout.current);
        if (!query.trim()) { setResults([]); setOpen(false); return; }
        timeout.current = setTimeout(() => fetchResults(query), 300);
        return () => clearTimeout(timeout.current);
    }, [query]);

    useEffect(() => {
        const h = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, []);

    const available = results.filter(r => !excludeIds.includes(r.id));

    return (
        <div ref={wrapRef} className="relative">
            <div className="flex items-center gap-2 bg-bg-app outline-1 -outline-offset-1 outline-border-line rounded-xl px-4 h-11 focus-within:outline-brand-primary focus-within:bg-bg-card transition-all">
                {loading
                    ? <Loader2 size={16} className="text-brand-primary animate-spin shrink-0" />
                    : <Search size={16} className="text-text-muted shrink-0" />
                }
                <input
                    type="text"
                    value={query}
                    onChange={e => { hasTyped.current = true; setQuery(e.target.value); }}
                    onFocus={() => { if (results.length > 0) { setOpen(true); return; } fetchResults(""); }}
                    placeholder={placeholder}
                    className="flex-1 text-sm outline-none bg-transparent text-text-main placeholder:text-text-muted font-sans"
                />
            </div>
            {open && !loading && available.length > 0 && (
                <div className="absolute z-50 top-full mt-2 w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-xl shadow-lg overflow-hidden flex flex-col p-1">
                    {available.map(c => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => { onPick(c); setQuery(""); setResults([]); setOpen(false); hasTyped.current = false; }}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-text-main hover:bg-bg-app flex items-center gap-2.5 transition-colors font-sans"
                        >
                            <BookOpen size={16} className="text-text-muted shrink-0" />
                            <span className="flex-1 truncate font-medium">{c.name}</span>
                        </button>
                    ))}
                </div>
            )}
            {open && !loading && query.trim() && available.length === 0 && (
                <div className="absolute z-50 top-full mt-2 w-full bg-bg-card outline-1 -outline-offset-1 outline-border-line rounded-xl shadow-sm px-4 py-3 text-sm text-text-muted font-sans text-center">
                    Sin resultados
                </div>
            )}
        </div>
    );
}

import React, { useState, useEffect, useRef } from "react";
import { XCircle, Loader2, ChevronDown, Search } from "lucide-react";

export interface AsyncOption {
  value: string;
  label: string;
}

interface AsyncSelectProps {
  label?: string;
  placeholder?: string;
  helperText?: string;
  icon?: React.ReactNode;
  
  value?: string; 
  initialDisplayValue?: string; 
  onChange: (value: string, option?: AsyncOption) => void;
  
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
  loadOptions,
  disabled = false,
}) => {
  const [inputValue, setInputValue] = useState(initialDisplayValue);
  const [options, setOptions] = useState<AsyncOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialDisplayValue) {
      setInputValue(initialDisplayValue);
    }
  }, [initialDisplayValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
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
        console.error("Error loading options:", err);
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
    <div className="w-full relative inline-flex flex-col justify-center items-start gap-1.5 font-sans" ref={containerRef}>
      
      {label && (
        <div className="text-gray-700 text-sm font-medium">{label}</div>
      )}

      <div 
        className={`
            self-stretch h-10 px-3 bg-white rounded-md shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] 
            outline-1 -outline-offset-1 inline-flex items-center gap-3.5 relative
            ${isOpen ? 'outline-primary ring-1 ring-primary' : 'outline-gray-300'}
            ${disabled ? 'bg-gray-50 cursor-not-allowed opacity-75' : ''}
        `}
      >
        <div className="w-7 h-7 relative flex justify-center items-center shrink-0">
          <div className="w-7 h-7 absolute bg-gray-100 rounded-full"></div>
          <span className="shrink-0 text-stone-400 relative z-10">
            {icon || <Search size={14} />}
          </span>
        </div>

        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
             if(inputValue && !value) setIsOpen(true);
          }}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 h-full w-full bg-transparent border-none outline-none text-gray-900 text-sm font-normal placeholder:text-gray-400"
        />

        <div className="w-5 h-5 flex justify-center items-center shrink-0">
          {loading ? (
            <Loader2 className="w-4 h-4 text-primary animate-spin" />
          ) : inputValue ? (
            <button onClick={handleClear} className="hover:text-red-500 text-gray-300 transition-colors">
                <XCircle className="w-4 h-4" />
            </button>
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-300" />
          )}
        </div>
      </div>

      {isOpen && options.length > 0 && (
        <div className="absolute top-[calc(100%+4px)] left-0 w-full bg-white rounded-md shadow-lg border border-gray-100 py-1 z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1">
            {options.map((opt) => (
                <button
                    key={opt.value}
                    onClick={() => handleSelect(opt)}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-primary transition-colors flex items-center justify-between group"
                >
                    <span>{opt.label}</span>
                    {opt.value === value && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </button>
            ))}
        </div>
      )}
      
      {isOpen && !loading && inputValue && options.length === 0 && (
         <div className="absolute top-[calc(100%+4px)] left-0 w-full bg-white rounded-md shadow-lg border border-gray-100 p-3 text-center z-50">
            <span className="text-xs text-gray-400">No results found</span>
         </div>
      )}

      {helperText && <div className="text-gray-500 text-xs font-normal">{helperText}</div>}
    </div>
  );
};
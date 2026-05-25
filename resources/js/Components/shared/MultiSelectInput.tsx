import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { ChevronDown, Check, X } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface MultiSelectInputProps {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  value: string[];
  onChange: (values: string[]) => void;
  className?: string;
  disabled?: boolean;
}

export const MultiSelectInput: React.FC<MultiSelectInputProps> = ({
  label,
  options,
  placeholder = 'Seleccionar',
  value = [],
  onChange,
  className = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  // Internal state for immediate visual feedback — synced from prop after Inertia responds
  const [internalValue, setInternalValue] = useState<string[]>(value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setInternalValue(prev => {
      const prevKey = [...prev].sort().join('\0');
      const nextKey = [...value].sort().join('\0');
      return prevKey === nextKey ? prev : value;
    });
  }, [value]);

  const allSelected = options.length > 0 && internalValue.length === options.length;

  const calculatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const maxH = 264;
    const showAbove = spaceBelow < maxH + 8 && rect.top > spaceBelow;

    setDropdownStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
      ...(showAbove
        ? { bottom: window.innerHeight - rect.top + 6, top: 'auto' }
        : { top: rect.bottom + 6 }),
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (triggerRef.current?.contains(e.target as Node)) return;
      if (dropdownRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
    };
    // Only close on scroll events that originate outside the dropdown itself
    const handleScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
    } else {
      calculatePosition();
      setIsOpen(true);
    }
  };

  const toggleOption = (optValue: string) => {
    const next = internalValue.includes(optValue)
      ? internalValue.filter(v => v !== optValue)
      : [...internalValue, optValue];
    setInternalValue(next);
    onChange(next);
  };

  const toggleAll = () => {
    const next = allSelected ? [] : options.map(o => o.value);
    setInternalValue(next);
    onChange(next);
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setInternalValue([]);
    onChange([]);
  };

  const triggerLabel = () => {
    if (internalValue.length === 0) return null;
    if (internalValue.length === 1) return options.find(o => o.value === internalValue[0])?.label;
    return `${internalValue.length} seleccionados`;
  };

  const displayLabel = triggerLabel();

  const dropdown = isOpen
    ? ReactDOM.createPortal(
        <div
          ref={dropdownRef}
          style={dropdownStyle}
          className="bg-bg-card rounded-xl shadow-lg border border-border-line py-1.5 max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150"
        >
          {options.length > 1 && (
            <>
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={toggleAll}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-xs font-semibold text-text-muted hover:bg-brand-surface hover:text-brand-primary transition-colors"
              >
                <Checkbox checked={allSelected} indeterminate={internalValue.length > 0 && !allSelected} />
                Seleccionar todo
              </button>
              <div className="h-px bg-border-line mx-2 my-1" />
            </>
          )}

          {options.map(opt => {
            const isSelected = internalValue.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => toggleOption(opt.value)}
                className={`
                  w-full text-left px-3.5 py-2
                  text-sm font-medium font-sans
                  flex items-center gap-2.5
                  transition-colors duration-100
                  ${isSelected
                    ? 'text-brand-primary bg-brand-surface'
                    : 'text-text-body hover:bg-brand-surface hover:text-brand-primary'}
                `}
              >
                <Checkbox checked={isSelected} />
                {opt.label}
              </button>
            );
          })}
        </div>,
        document.body,
      )
    : null;

  return (
    <div className={`flex flex-col justify-center items-start gap-1.5 ${className}`}>
      {label && (
        <span className="text-sm font-medium text-text-body font-sans">
          {label}
        </span>
      )}

      <div className="relative w-full">
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={handleToggle}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-multiselectable="true"
          className={`
            w-full h-10 pl-3.5 py-2
            ${internalValue.length > 0 ? 'pr-16' : 'pr-9'}
            bg-bg-card rounded-xl shadow-sm
            outline-1 -outline-offset-1
            text-sm font-medium font-sans text-left
            cursor-pointer transition-all duration-150
            disabled:bg-bg-app disabled:text-text-muted disabled:cursor-not-allowed
            ${isOpen
              ? 'outline-2 -outline-offset-2 outline-brand-primary'
              : 'outline-border-line hover:outline-brand-primary/40'}
            ${internalValue.length === 0 ? 'text-text-muted' : 'text-text-main'}
          `}
        >
          {displayLabel ?? placeholder}
        </button>

        {internalValue.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="absolute right-8 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-brand-primary transition-colors"
            title="Quitar selección"
          >
            <X size={13} />
          </button>
        )}

        <div className={`
          absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none
          text-brand-primary transition-transform duration-200
          ${isOpen ? 'rotate-180' : ''}
        `}>
          <ChevronDown size={16} strokeWidth={2.5} />
        </div>
      </div>

      {dropdown}
    </div>
  );
};

// ─── Checkbox visual subcomponent ─────────────────────────────────────────────

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
}

const Checkbox: React.FC<CheckboxProps> = ({ checked, indeterminate = false }) => (
  <span className={`
    w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors
    ${checked || indeterminate ? 'bg-brand-primary border-brand-primary' : 'border-border-line bg-bg-card'}
  `}>
    {checked && !indeterminate && <Check size={10} strokeWidth={3} className="text-white" />}
    {indeterminate && <span className="w-2 h-0.5 bg-white rounded-full" />}
  </span>
);

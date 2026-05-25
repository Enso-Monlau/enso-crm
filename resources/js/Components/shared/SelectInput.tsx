import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
}

export const SelectInput: React.FC<SelectInputProps> = ({
  label,
  options,
  placeholder = 'Seleccionar',
  className = '',
  value,
  onChange,
  disabled = false,
  required = false,
  name,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find(opt => opt.value === value);
  const isEmpty = !value || value === '';

  const calculatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const maxH = 240;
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
    const handleScroll = () => setIsOpen(false);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  const handleSelect = (optValue: string) => {
    onChange?.({ target: { value: optValue } });
    setIsOpen(false);
  };

  const handleToggle = () => {
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
    } else {
      calculatePosition();
      setIsOpen(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setIsOpen(false); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle();
      return;
    }
    const idx = options.findIndex(o => o.value === value);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) { calculatePosition(); setIsOpen(true); return; }
      const next = options[Math.min(idx + 1, options.length - 1)];
      if (next) handleSelect(next.value);
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = options[Math.max(idx - 1, 0)];
      if (prev) handleSelect(prev.value);
    }
  };

  const dropdown = isOpen
    ? ReactDOM.createPortal(
        <div
          ref={dropdownRef}
          style={dropdownStyle}
          className="bg-bg-card rounded-xl shadow-lg border border-border-line py-1.5 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150"
        >
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => handleSelect(opt.value)}
              className={`
                w-full text-left px-3.5 py-2
                text-sm font-medium font-sans
                flex items-center justify-between gap-2
                transition-colors duration-100
                ${opt.value === value
                  ? 'text-brand-primary bg-brand-surface'
                  : 'text-text-body hover:bg-brand-surface hover:text-brand-primary'}
              `}
            >
              {opt.label}
              {opt.value === value && <Check size={14} className="shrink-0" />}
            </button>
          ))}
        </div>,
        document.body,
      )
    : null;

  return (
    <div className={`flex flex-col justify-center items-start gap-1.5 ${className}`}>
      {label && (
        <label className="text-sm font-medium text-text-body font-sans">
          {label} {required && <span className="text-state-error">*</span>}
        </label>
      )}

      <div className="relative w-full">
        <button
          ref={triggerRef}
          type="button"
          name={name}
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className={`
            w-full h-10 pl-3.5 pr-9 py-2
            bg-bg-card rounded-xl shadow-sm
            outline-1 -outline-offset-1
            text-sm font-medium font-sans text-left
            cursor-pointer transition-all duration-150
            disabled:bg-bg-app disabled:text-text-muted disabled:cursor-not-allowed
            ${isOpen
              ? 'outline-2 -outline-offset-2 outline-brand-primary'
              : 'outline-border-line hover:outline-brand-primary/40'}
            ${isEmpty ? 'text-text-muted' : 'text-text-main'}
          `}
        >
          {selectedOption?.label ?? placeholder}
        </button>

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

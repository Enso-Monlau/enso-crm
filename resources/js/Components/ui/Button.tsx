import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon-only' | 'danger' | 'danger-icon' | 'danger-icon-rounded';
type IconPosition = 'left' | 'right';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: IconPosition; 
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  isLoading = false,
  icon,
  iconPosition = 'left', 
  className = '',
  disabled,
  ...props 
}) => {
  
  // Base: Transiciones suaves, sin outline por defecto, focus-visible accesible
  const baseStyles = "inline-flex items-center justify-center font-medium text-sm font-sans transition-all focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50 disabled:pointer-events-none select-none";

  const variants = {
    primary: "h-10 bg-brand-primary text-white shadow-sm hover:shadow hover:bg-brand-primary/90 px-4 gap-2.5 rounded-md",
    
    // Secondary usa outline en lugar de border para no sumar 2px al height
    secondary: "h-10 bg-brand-surface text-brand-primary outline outline-1 -outline-offset-1 outline-brand-primary shadow-sm hover:bg-brand-primary/10 px-4 gap-2.5 rounded-md",
    
    ghost: "bg-transparent text-text-body hover:bg-bg-app hover:text-text-main px-3 gap-2 rounded-md",
    
    // Icon-only ahora tiene un tamaño más consistente (h-9 w-9 para encajar mejor en tablas)
    'icon-only': "w-9 h-9 bg-brand-surface text-brand-primary rounded-full hover:bg-brand-primary/10 gap-0",

    danger: "h-10 bg-state-error-subtle text-state-error outline outline-1 -outline-offset-1 outline-state-error shadow-sm hover:bg-state-error/20 px-4 gap-2.5 rounded-md",
    'danger-icon': "w-10 h-10 bg-state-error-subtle text-state-error outline outline-1 -outline-offset-1 outline-state-error shadow-sm hover:bg-state-error/20 rounded-md gap-0",
    'danger-icon-rounded': "w-9 h-9 bg-state-error-subtle text-state-error rounded-full hover:bg-brand-primary/10 gap-0",

  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}

      {!isLoading && icon && iconPosition === 'left' && (
        <span className="shrink-0 flex items-center justify-center">{icon}</span>
      )}

      {variant !== 'icon-only' && variant !== 'danger-icon' && children && (
        <span>{children}</span>
      )}

      {!isLoading && icon && iconPosition === 'right' && (
        <span className="shrink-0 flex items-center justify-center">{icon}</span>
      )}
    </button>
  );
};
import React from 'react';

// Tipamos las variantes posibles basándonos en tu paleta
type RoleVariant = 'brand' | 'fp' | 'eso' | 'success' | 'warning' | 'error' | 'info';

interface RoleBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  role: string;
  variant?: RoleVariant;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ 
  role, 
  variant = 'info', 
  className = '', 
  ...props 
}) => {
  // Mapeamos cada variante a sus clases de superficie y texto primario
  const variants: Record<RoleVariant, string> = {
    brand: 'bg-brand-surface text-brand-primary',
    fp: 'bg-fp-surface text-fp-primary',
    eso: 'bg-eso-surface text-eso-primary',
    success: 'bg-state-success-subtle text-state-success',
    warning: 'bg-state-warning-subtle text-state-warning',
    error: 'bg-state-error-subtle text-state-error',
    info: 'bg-state-info-subtle text-state-info',
  };

  return (
    <span 
      className={`
        inline-flex items-center justify-center 
        px-2.5 py-1 
        rounded-full 
        text-xs font-medium tracking-wide
        ${variants[variant]} 
        ${className}
      `}
      {...props}
    >
      {/* Opcional: Puedes agregar un pequeño punto indicador antes del texto si quieres un toque más técnico */}
      {/* <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-70" /> */}
      {role}
    </span>
  );
};